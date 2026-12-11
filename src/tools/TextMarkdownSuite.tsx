import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Download } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { DiffCheckerTool } from './DevDiffRegexJwtSuite';
import type { DroppedPayload } from '../types/jellykit';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function safeHref(url: string): string {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:|#|\/)/i.test(trimmed)) return escapeHtml(trimmed);
  return '#';
}

function markdownToSafeHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeBuf: string[] = [];
  let inList: 'ul' | 'ol' | null = null;

  const closeList = () => {
    if (inList) {
      out.push(`</${inList}>`);
      inList = null;
    }
  };

  const inline = (raw: string) => {
    let s = escapeHtml(raw);
    s = s.replace(/`([^`]+)`/g, '<code style="background:rgba(127,127,127,0.16);padding:1px 5px;border-radius:4px;font-family:monospace;font-size:0.9em">$1</code>');
    s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, (_, alt: string, url: string) => `<img src="${safeHref(url)}" alt="${escapeHtml(alt)}" style="max-width:100%;border-radius:6px;" />`);
    s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label: string, url: string) => `<a href="${safeHref(url)}" target="_blank" rel="noreferrer" style="color:#eb5219;text-decoration:underline;">${label}</a>`);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*]+)\*/g, '<em>$1</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    return s;
  };

  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      closeList();
      if (inCode) {
        out.push(`<pre style="background:rgba(0,0,0,0.08);padding:12px;border-radius:8px;overflow:auto;font-family:monospace;font-size:12px;"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        codeBuf = [];
        inCode = false;
      } else {
        inCode = true;
      }
      continue;
    }
    if (inCode) {
      codeBuf.push(line);
      continue;
    }
    if (!line.trim()) {
      closeList();
      continue;
    }
    const h = line.match(/^(#{1,6})\s+(.*)$/);
    if (h) {
      closeList();
      const lvl = h[1].length;
      const size = ['1.5rem', '1.25rem', '1.1rem', '1rem', '0.95rem', '0.9rem'][lvl - 1];
      out.push(`<h${lvl} style="font-size:${size};font-weight:700;margin:0.8em 0 0.4em;">${inline(h[2])}</h${lvl}>`);
      continue;
    }
    if (/^(-{3,}|\*{3,}|_{3,})$/.test(line.trim())) {
      closeList();
      out.push('<hr style="border:0;border-top:1px solid rgba(127,127,127,0.3);margin:1em 0;" />');
      continue;
    }
    if (line.startsWith('> ')) {
      closeList();
      out.push(`<blockquote style="border-left:3px solid #eb5219;padding-left:12px;opacity:0.85;margin:0.6em 0;">${inline(line.slice(2))}</blockquote>`);
      continue;
    }
    const ul = line.match(/^\s*[-*+]\s+(.*)$/);
    if (ul) {
      if (inList !== 'ul') {
        closeList();
        inList = 'ul';
        out.push('<ul style="list-style:disc;padding-left:20px;margin:0.5em 0;">');
      }
      out.push(`<li>${inline(ul[1])}</li>`);
      continue;
    }
    const ol = line.match(/^\s*\d+\.\s+(.*)$/);
    if (ol) {
      if (inList !== 'ol') {
        closeList();
        inList = 'ol';
        out.push('<ol style="list-style:decimal;padding-left:20px;margin:0.5em 0;">');
      }
      out.push(`<li>${inline(ol[1])}</li>`);
      continue;
    }
    closeList();
    out.push(`<p style="margin:0.5em 0;line-height:1.65;">${inline(line)}</p>`);
  }
  closeList();
  return out.join('\n');
}

const SAMPLE_MD = `# Jellykit Markdown Studio

Write **clean Markdown** with a live, sanitized preview — *100% locally in your browser*.

## Key Features
- Zero server uploads or sign-up
- Export clean HTML or \`.md\` files
- GitHub-style heading anchors

> Everything runs right in your browser tab.

\`\`\`ts
const status = "ready";
console.log(\`Jellykit: \${status}\`);
\`\`\`

Visit [Jellykit Text Tools](https://jellykit.site/text/) for more utilities.`;

/* ---------------- 1. MARKDOWN EDITOR & PREVIEW ---------------- */
export const MarkdownEditorPreviewTool: React.FC<{
  mode: 'editor' | 'preview';
  initialPayload?: DroppedPayload;
  onRecordFile?: (f: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [md, setMd] = useState(SAMPLE_MD);
  const [editing, setEditing] = useState(mode === 'editor');
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    setEditing(mode === 'editor');
  }, [mode]);

  useEffect(() => {
    if (initialPayload?.text) setMd(initialPayload.text);
    else if (initialPayload?.file) {
      onRecordFile?.(initialPayload.file);
      void initialPayload.file.text().then(setMd);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload]);

  const html = useMemo(() => markdownToSafeHtml(md), [md]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Drop a .md or .txt file to load"
        hint="Or edit Markdown directly below"
        accept=".md,.markdown,.txt"
        onFiles={(f) => {
          if (f[0]) {
            onRecordFile?.(f[0]);
            void f[0].text().then(setMd);
          }
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {editing ? 'Full-Width Preview' : 'Show Editor'}
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void copy(html, 'html')}
            className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            {copiedKey === 'html' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy HTML
          </button>
          <button
            type="button"
            onClick={() => downloadBlob(new Blob([md], { type: 'text/markdown' }), 'document.md')}
            className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download .md
          </button>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${editing ? 'lg:grid-cols-2' : ''} gap-4`}>
        {editing && (
          <textarea
            rows={16}
            value={md}
            onChange={(e) => setMd(e.target.value)}
            className="glass-recessed w-full rounded-lg p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none"
          />
        )}
        <div
          className="glass-recessed rounded-lg p-5 text-sm text-[var(--text-primary)] min-h-[360px] overflow-auto"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </div>
    </div>
  );
};

/* ---------------- 2. MARKDOWN <-> HTML CONVERTERS ---------------- */
function htmlNodeToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent ?? '';
  if (node.nodeType !== Node.ELEMENT_NODE) return '';
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'script' || tag === 'style') return '';
  const children = Array.from(el.childNodes).map(htmlNodeToMarkdown).join('');
  switch (tag) {
    case 'h1': return `# ${children.trim()}\n\n`;
    case 'h2': return `## ${children.trim()}\n\n`;
    case 'h3': return `### ${children.trim()}\n\n`;
    case 'h4': return `#### ${children.trim()}\n\n`;
    case 'p': return `${children.trim()}\n\n`;
    case 'br': return '\n';
    case 'hr': return '---\n\n';
    case 'strong':
    case 'b': return `**${children}**`;
    case 'em':
    case 'i': return `*${children}*`;
    case 'code':
      return el.parentElement?.tagName.toLowerCase() === 'pre' ? children : `\`${children}\``;
    case 'pre': return `\`\`\`\n${children.trim()}\n\`\`\`\n\n`;
    case 'blockquote': return `${children.trim().split('\n').map((l) => `> ${l}`).join('\n')}\n\n`;
    case 'a': return `[${children}](${el.getAttribute('href') ?? '#'})`;
    case 'img': return `![${el.getAttribute('alt') ?? ''}](${el.getAttribute('src') ?? ''})`;
    case 'li': {
      const parent = el.parentElement?.tagName.toLowerCase();
      if (parent === 'ol') {
        const idx = Array.from(el.parentElement!.children).indexOf(el) + 1;
        return `${idx}. ${children.trim()}\n`;
      }
      return `- ${children.trim()}\n`;
    }
    case 'ul':
    case 'ol': return `${children}\n`;
    default: return children;
  }
}

export const MarkdownHtmlConvertTool: React.FC<{ mode: 'md-to-html' | 'html-to-md' }> = ({ mode }) => {
  const [input, setInput] = useState(
    mode === 'md-to-html'
      ? SAMPLE_MD
      : '<h1>Jellykit</h1>\n<p>Convert <strong>sanitized HTML</strong> into clean <em>Markdown</em>.</p>\n<ul><li>Fast</li><li>Local</li></ul>'
  );
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    if (mode === 'md-to-html') return markdownToSafeHtml(input);
    const doc = new DOMParser().parseFromString(input, 'text/html');
    return htmlNodeToMarkdown(doc.body).replace(/\n{3,}/g, '\n\n').trim();
  }, [input, mode]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={() => void copy(output, 'mhc')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'mhc' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'mhc' ? 'Copied' : 'Copy Output'}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={12}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)] overflow-auto">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 3. MARKDOWN TOC, LINKS, FORMATTER & DIFF ---------------- */
export const MarkdownUtilityTool: React.FC<{ mode: 'toc' | 'links' | 'formatter' }> = ({ mode }) => {
  const [md, setMd] = useState(SAMPLE_MD);
  const [maxDepth, setMaxDepth] = useState(3);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    if (mode === 'toc') {
      const seen = new Map<string, number>();
      const items: string[] = [];
      for (const line of md.split(/\r?\n/)) {
        const m = line.match(/^(#{1,6})\s+(.+)$/);
        if (!m) continue;
        const level = m[1].length;
        if (level > maxDepth) continue;
        const title = m[2].trim();
        let slug = title
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .trim()
          .replace(/\s+/g, '-');
        const count = seen.get(slug) ?? 0;
        seen.set(slug, count + 1);
        if (count > 0) slug = `${slug}-${count}`;
        items.push(`${'  '.repeat(level - 1)}- [${title}](#${slug})`);
      }
      return items.join('\n') || 'No headings found.';
    }

    if (mode === 'links') {
      const found: string[] = [];
      for (const m of md.matchAll(/(!?)\[([^\]]*)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) {
        found.push(`${m[1] ? '[IMAGE]' : '[LINK]'} ${m[2] || '(untitled)'} -> ${m[3]}`);
      }
      for (const m of md.matchAll(/^\[([^\]]+)\]:\s+(\S+)/gm)) {
        found.push(`[REF:${m[1]}] -> ${m[2]}`);
      }
      return found.join('\n') || 'No links or images found.';
    }

    // Formatter: normalize headings, bullets, trailing spaces, blank lines
    return md
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map((line) =>
        line
          .replace(/\s+$/, '')
          .replace(/^(#{1,6})([^\s#])/, '$1 $2')
          .replace(/^(\s*)[*+]\s+/, '$1- ')
      )
      .join('\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
  }, [md, mode, maxDepth]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {mode === 'toc' ? (
          <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
            <span>Max Heading Level</span>
            <select
              value={maxDepth}
              onChange={(e) => setMaxDepth(Number(e.target.value))}
              className="glass-pill rounded-md px-2.5 py-1.5 text-xs font-semibold bg-transparent"
            >
              {[2, 3, 4, 6].map((n) => (
                <option key={n} value={n} className="bg-white dark:bg-slate-900">H{n}</option>
              ))}
            </select>
          </label>
        ) : (
          <span className="font-mono text-[11px] uppercase text-[var(--text-muted)]">
            {mode === 'links' ? 'Extracted Links & Images' : 'Normalized Markdown'}
          </span>
        )}
        <button
          type="button"
          onClick={() => void copy(output, 'mdu')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'mdu' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'mdu' ? 'Copied' : 'Copy'}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={11}
          value={md}
          onChange={(e) => setMd(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)] overflow-auto">
          {output}
        </pre>
      </div>
    </div>
  );
};

export const MarkdownDiffTool: React.FC = () => <DiffCheckerTool />;
