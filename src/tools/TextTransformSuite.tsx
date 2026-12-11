import React, { useState, useMemo } from 'react';
import { Copy, Check, RefreshCw } from 'lucide-react';
import { DiffCheckerTool } from './DevDiffRegexJwtSuite';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. TEXT CLEANER (ALL-IN-ONE) ---------------- */
export const TextCleanerTool: React.FC = () => {
  const [input, setInput] = useState(
    '  “Hello   world”   \n\n  apple  \nbanana\n  apple  \n\n  ‘Jellykit’   runs   locally — zero uploads.  '
  );
  const [trimLines, setTrimLines] = useState(true);
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [removeEmpty, setRemoveEmpty] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const [straightQuotes, setStraightQuotes] = useState(true);
  const [sortLines, setSortLines] = useState(false);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    let text = input;
    if (straightQuotes) {
      text = text
        .replace(/[\u201C\u201D]/g, '"')
        .replace(/[\u2018\u2019]/g, "'")
        .replace(/\u2014/g, '--')
        .replace(/\u2013/g, '-');
    }
    let lines = text.split(/\r?\n/);
    if (trimLines) lines = lines.map((l) => l.trim());
    if (collapseSpaces) lines = lines.map((l) => l.replace(/[ \t]{2,}/g, ' '));
    if (removeEmpty) lines = lines.filter((l) => l.trim() !== '');
    if (dedupe) lines = Array.from(new Set(lines));
    if (sortLines) lines = [...lines].sort((a, b) => a.localeCompare(b));
    return lines.join('\n');
  }, [input, trimLines, collapseSpaces, removeEmpty, dedupe, straightQuotes, sortLines]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Trim Lines', val: trimLines, set: setTrimLines },
          { label: 'Collapse Spaces', val: collapseSpaces, set: setCollapseSpaces },
          { label: 'Remove Empty', val: removeEmpty, set: setRemoveEmpty },
          { label: 'Dedupe Lines', val: dedupe, set: setDedupe },
          { label: 'Smart Quotes → Straight', val: straightQuotes, set: setStraightQuotes },
          { label: 'Sort A–Z', val: sortLines, set: setSortLines },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => opt.set(!opt.val)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
              opt.val ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Cleaned Output</span>
            <button
              type="button"
              onClick={() => void copy(output, 'tc')}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
            >
              {copiedKey === 'tc' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'tc' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="glass-recessed min-h-[196px] w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">
            {output}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. LINE & TEXT TRANSFORMS ---------------- */
export type LineTransformMode =
  | 'dedupe'
  | 'sort'
  | 'reverse'
  | 'remove-empty'
  | 'shuffle'
  | 'trim'
  | 'collapse-spaces'
  | 'line-numbers'
  | 'strip-html'
  | 'smart-quotes';

export const LineTransformTool: React.FC<{ mode: LineTransformMode }> = ({ mode }) => {
  const [input, setInput] = useState(() => {
    if (mode === 'strip-html') return '<article><h2>Jellykit</h2><p>Strip <strong>HTML tags</strong> safely &amp; cleanly.</p></article>';
    if (mode === 'smart-quotes') return '“Quoted text” with ‘curly apostrophes’ and an em—dash.';
    if (mode === 'line-numbers') return 'First line\nSecond line\nThird line';
    return 'banana\napple\n\n  cherry  \napple\ndate 10\ndate 2';
  });
  const [sortType, setSortType] = useState<'alpha' | 'natural' | 'length' | 'desc'>('alpha');
  const [caseSensitive, setCaseSensitive] = useState(true);
  const [lineNumOp, setLineNumOp] = useState<'add' | 'remove'>('add');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    if (mode === 'strip-html') {
      const doc = new DOMParser().parseFromString(input, 'text/html');
      return (doc.body.textContent ?? '').trim();
    }
    if (mode === 'smart-quotes') {
      return input
        .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
        .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
        .replace(/\u2014/g, '--')
        .replace(/\u2013/g, '-');
    }
    const lines = input.split(/\r?\n/);
    switch (mode) {
      case 'dedupe': {
        const seen = new Set<string>();
        return lines
          .filter((l) => {
            const k = caseSensitive ? l : l.toLowerCase();
            if (seen.has(k)) return false;
            seen.add(k);
            return true;
          })
          .join('\n');
      }
      case 'sort': {
        const copyLines = [...lines];
        if (sortType === 'alpha') copyLines.sort((a, b) => a.localeCompare(b));
        else if (sortType === 'desc') copyLines.sort((a, b) => b.localeCompare(a));
        else if (sortType === 'natural') copyLines.sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
        else copyLines.sort((a, b) => a.length - b.length);
        return copyLines.join('\n');
      }
      case 'reverse':
        return [...lines].reverse().join('\n');
      case 'remove-empty':
        return lines.filter((l) => l.trim().length > 0).join('\n');
      case 'shuffle': {
        void shuffleSeed;
        const arr = [...lines];
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr.join('\n');
      }
      case 'trim':
        return lines.map((l) => l.trim()).join('\n');
      case 'collapse-spaces':
        return lines.map((l) => l.replace(/[ \t]{2,}/g, ' ')).join('\n');
      case 'line-numbers':
        return lineNumOp === 'add'
          ? lines.map((l, i) => `${i + 1}. ${l}`).join('\n')
          : lines.map((l) => l.replace(/^\s*\d+[.):\-\s]+/, '')).join('\n');
    }
  }, [input, mode, sortType, caseSensitive, lineNumOp, shuffleSeed]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'sort' && (
            <select
              value={sortType}
              onChange={(e) => setSortType(e.target.value as typeof sortType)}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent"
            >
              <option value="alpha" className="bg-white dark:bg-slate-900">Alphabetical (A–Z)</option>
              <option value="desc" className="bg-white dark:bg-slate-900">Reverse (Z–A)</option>
              <option value="natural" className="bg-white dark:bg-slate-900">Natural Numeric</option>
              <option value="length" className="bg-white dark:bg-slate-900">By Line Length</option>
            </select>
          )}
          {mode === 'dedupe' && (
            <button
              type="button"
              onClick={() => setCaseSensitive((v) => !v)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                caseSensitive ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {caseSensitive ? 'Case-Sensitive' : 'Case-Insensitive'}
            </button>
          )}
          {mode === 'line-numbers' && (
            <div className="flex gap-1.5">
              {(['add', 'remove'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setLineNumOp(op)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${
                    lineNumOp === op ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                  }`}
                >
                  {op} numbers
                </button>
              ))}
            </div>
          )}
          {mode === 'shuffle' && (
            <button
              type="button"
              onClick={() => setShuffleSeed((s) => s + 1)}
              className="hw-primary inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Re-shuffle
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => void copy(output, 'lt')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'lt' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'lt' ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 3. FIND & REPLACE ---------------- */
export const FindReplaceTool: React.FC = () => {
  const [text, setText] = useState('foo bar FOO baz foo_123');
  const [find, setFind] = useState('foo');
  const [replace, setReplace] = useState('jellykit');
  const [useRegex, setUseRegex] = useState(false);
  const [caseInsensitive, setCaseInsensitive] = useState(true);
  const { copiedKey, copy } = useCopyFlag();

  const res = useMemo(() => {
    if (!find) return { ok: true as const, count: 0, output: text };
    try {
      const flags = `g${caseInsensitive ? 'i' : ''}`;
      const re = new RegExp(useRegex ? find : find.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
      const count = (text.match(re) ?? []).length;
      return { ok: true as const, count, output: text.replace(re, replace) };
    } catch (e) {
      return { ok: false as const, count: 0, output: e instanceof Error ? e.message : 'Invalid regex' };
    }
  }, [text, find, replace, useRegex, caseInsensitive]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input type="text" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find..." className="glass-recessed rounded-md px-3.5 py-2 font-mono text-xs" />
        <input type="text" value={replace} onChange={(e) => setReplace(e.target.value)} placeholder="Replace with..." className="glass-recessed rounded-md px-3.5 py-2 font-mono text-xs" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setUseRegex((v) => !v)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${useRegex ? 'hw-primary' : 'glass-pill'}`}>
            Regex
          </button>
          <button type="button" onClick={() => setCaseInsensitive((v) => !v)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${!caseInsensitive ? 'hw-primary' : 'glass-pill'}`}>
            Match Case
          </button>
          <span className="font-mono text-xs text-[var(--accent)]">{res.count} replaced</span>
        </div>
        <button type="button" onClick={() => void copy(res.output, 'fr')} className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold">
          {copiedKey === 'fr' ? 'Copied' : 'Copy Output'}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs" />
        <pre className={`glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap ${res.ok ? 'text-[var(--text-primary)]' : 'text-rose-500'}`}>
          {res.output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 4. TEXT EXTRACTORS ---------------- */
export type ExtractorMode = 'urls' | 'emails' | 'hashtags' | 'mentions' | 'numbers' | 'phones';

const EXTRACTOR_CONFIG: Record<ExtractorMode, { regex: RegExp; sample: string }> = {
  urls: {
    regex: /https?:\/\/[^\s<>"')]+/gi,
    sample: 'Visit https://jellykit.site/text/ or https://github.com/abhinavxj for docs.',
  },
  emails: {
    regex: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
    sample: 'Reach out to hello@jellykit.site, support@example.org, or hello@jellykit.site.',
  },
  hashtags: {
    regex: /#[A-Za-z0-9_]+/g,
    sample: 'Building #PrivacyFirst #WebTools with #TypeScript and #React!',
  },
  mentions: {
    regex: /@[A-Za-z0-9_.-]+/g,
    sample: 'Thanks @abhinavxj and @jellykit_team for shipping this!',
  },
  numbers: {
    regex: /-?\d+(?:\.\d+)?/g,
    sample: 'Processed 134 dev tools, 69 text utilities, -12.5 offset, and 99.9% uptime.',
  },
  phones: {
    regex: /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/g,
    sample: 'Call +1 (415) 555-2671 or 212-555-0198 during business hours.',
  },
};

export const TextExtractorTool: React.FC<{ mode: ExtractorMode }> = ({ mode }) => {
  const [text, setText] = useState(EXTRACTOR_CONFIG[mode].sample);
  const [dedupe, setDedupe] = useState(true);
  const { copiedKey, copy } = useCopyFlag();

  const items = useMemo(() => {
    const matches = text.match(EXTRACTOR_CONFIG[mode].regex) ?? [];
    return dedupe ? Array.from(new Set(matches)) : matches;
  }, [text, mode, dedupe]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDedupe((v) => !v)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${dedupe ? 'hw-primary' : 'glass-pill'}`}
          >
            Deduplicate
          </button>
          <span className="font-mono text-xs text-[var(--accent)]">{items.length} found</span>
        </div>
        <button
          type="button"
          onClick={() => void copy(items.join('\n'), 'ext')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'ext' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy List
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs" />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
          {items.join('\n') || '(no matches found)'}
        </pre>
      </div>
    </div>
  );
};

export const TextDiffTool: React.FC = () => <DiffCheckerTool />;
