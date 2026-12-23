import React, { useState, useEffect } from 'react';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Printer } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { extractPdfText } from './pdfEngine';
import type { DroppedPayload } from '../types/jellykit';

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let curr = '';
  for (const w of words) {
    if (!w) continue;
    if ((curr + ' ' + w).trim().length > maxChars) {
      if (curr) lines.push(curr);
      curr = w;
    } else {
      curr = (curr + ' ' + w).trim();
    }
  }
  if (curr) lines.push(curr);
  return lines.length > 0 ? lines : [''];
}

/* ---------------- 1. WORD (DOCX) / POWERPOINT (PPTX) / EXCEL (XLSX) TO PDF ---------------- */
export const OfficeToPdfTool: React.FC<{
  kind: 'docx' | 'pptx' | 'xlsx';
  onRecordFile: (file: File) => void;
}> = ({ kind, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewBlocks, setPreviewBlocks] = useState<string[]>([]);
  const [slides, setSlides] = useState<{ title: string; bullets: string[] }[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const parseFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setStatus(null);
    const buf = await f.arrayBuffer();

    if (kind === 'xlsx' && (f.name.toLowerCase().endsWith('.csv') || f.type === 'text/csv')) {
      const txt = new TextDecoder().decode(buf);
      const parsed = txt
        .split(/\r?\n/)
        .map((l) => l.split(',').map((c) => c.trim()))
        .filter((r) => r.some(Boolean));
      setRows(parsed);
      setStatus(`Parsed ${parsed.length} CSV rows.`);
      return;
    }

    const zip = await JSZip.loadAsync(buf);
    const parser = new DOMParser();

    if (kind === 'docx') {
      const docXml = await zip.file('word/document.xml')?.async('string');
      if (!docXml) {
        setStatus('Invalid DOCX: missing word/document.xml.');
        return;
      }
      const xml = parser.parseFromString(docXml, 'application/xml');
      const paras = Array.from(xml.getElementsByTagName('w:p')).map((p) =>
        Array.from(p.getElementsByTagName('w:t'))
          .map((t) => t.textContent ?? '')
          .join('')
          .trim()
      );
      const clean = paras.filter(Boolean);
      setPreviewBlocks(clean);
      setStatus(`Extracted ${clean.length} paragraphs from ${f.name}.`);
    } else if (kind === 'pptx') {
      const slideNames = Object.keys(zip.files)
        .filter((n) => /^ppt\/slides\/slide\d+\.xml$/i.test(n))
        .sort((a, b) => {
          const na = parseInt(a.match(/\d+/)?.[0] ?? '0', 10);
          const nb = parseInt(b.match(/\d+/)?.[0] ?? '0', 10);
          return na - nb;
        });
      const parsedSlides: { title: string; bullets: string[] }[] = [];
      for (const sName of slideNames) {
        const sXml = await zip.file(sName)?.async('string');
        if (!sXml) continue;
        const xml = parser.parseFromString(sXml, 'application/xml');
        const texts = Array.from(xml.getElementsByTagName('a:p'))
          .map((p) =>
            Array.from(p.getElementsByTagName('a:t'))
              .map((t) => t.textContent ?? '')
              .join('')
              .trim()
          )
          .filter(Boolean);
        parsedSlides.push({
          title: texts[0] ?? sName,
          bullets: texts.slice(1),
        });
      }
      setSlides(parsedSlides);
      setStatus(`Parsed ${parsedSlides.length} slides from ${f.name}.`);
    } else if (kind === 'xlsx') {
      const sharedXml = await zip.file('xl/sharedStrings.xml')?.async('string');
      const shared: string[] = [];
      if (sharedXml) {
        const sDoc = parser.parseFromString(sharedXml, 'application/xml');
        Array.from(sDoc.getElementsByTagName('si')).forEach((si) => {
          const val = Array.from(si.getElementsByTagName('t'))
            .map((t) => t.textContent ?? '')
            .join('');
          shared.push(val);
        });
      }
      const sheetName = Object.keys(zip.files).find((n) =>
        /^xl\/worksheets\/sheet\d+\.xml$/i.test(n)
      );
      const sheetXml = sheetName ? await zip.file(sheetName)?.async('string') : null;
      if (!sheetXml) {
        setStatus('Could not find worksheet XML in XLSX.');
        return;
      }
      const xDoc = parser.parseFromString(sheetXml, 'application/xml');
      const parsedRows: string[][] = [];
      Array.from(xDoc.getElementsByTagName('row')).forEach((row) => {
        const vals: string[] = [];
        Array.from(row.getElementsByTagName('c')).forEach((c) => {
          const t = c.getAttribute('t');
          const vEl = c.getElementsByTagName('v')[0];
          const isEl = c.getElementsByTagName('t')[0];
          let cellVal = vEl?.textContent ?? isEl?.textContent ?? '';
          if (t === 's' && cellVal !== '') {
            cellVal = shared[parseInt(cellVal, 10)] ?? cellVal;
          }
          vals.push(cellVal);
        });
        if (vals.some(Boolean)) parsedRows.push(vals);
      });
      setRows(parsedRows);
      setStatus(`Parsed ${parsedRows.length} rows from ${f.name}.`);
    }
  };

  const exportPdf = async () => {
    if (!file) return;
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);

    if (kind === 'docx') {
      const pw = 595.28;
      const ph = 841.89;
      let page = doc.addPage([pw, ph]);
      let y = ph - 48;
      for (const para of previewBlocks) {
        const lines = wrapLines(para, 82);
        for (const line of lines) {
          if (y < 48) {
            page = doc.addPage([pw, ph]);
            y = ph - 48;
          }
          page.drawText(line.replace(/[^\x20-\x7E]/g, ' '), {
            x: 48,
            y,
            size: 11,
            font,
            color: rgb(0.1, 0.1, 0.1),
          });
          y -= 16;
        }
        y -= 6;
      }
    } else if (kind === 'pptx') {
      const pw = 841.89;
      const ph = 473.5; // 16:9 slide
      for (const s of slides) {
        const page = doc.addPage([pw, ph]);
        page.drawRectangle({ x: 0, y: ph - 74, width: pw, height: 74, color: rgb(0.1, 0.1, 0.1) });
        page.drawText(s.title.slice(0, 72).replace(/[^\x20-\x7E]/g, ' '), {
          x: 42,
          y: ph - 46,
          size: 20,
          font: bold,
          color: rgb(1, 1, 1),
        });
        let y = ph - 116;
        for (const b of s.bullets) {
          for (const line of wrapLines(`• ${b}`, 86)) {
            if (y < 36) break;
            page.drawText(line.replace(/[^\x20-\x7E]/g, ' '), {
              x: 46,
              y,
              size: 13,
              font,
              color: rgb(0.15, 0.15, 0.15),
            });
            y -= 20;
          }
          y -= 6;
        }
      }
    } else {
      const pw = 841.89;
      const ph = 595.28;
      let page = doc.addPage([pw, ph]);
      let y = ph - 40;
      const cols = Math.max(1, ...rows.map((r) => r.length));
      const colW = (pw - 64) / cols;
      rows.forEach((r, ri) => {
        if (y < 40) {
          page = doc.addPage([pw, ph]);
          y = ph - 40;
        }
        if (ri === 0 || ri % 2 === 1) {
          page.drawRectangle({
            x: 32,
            y: y - 4,
            width: pw - 64,
            height: 18,
            color: ri === 0 ? rgb(0.12, 0.12, 0.12) : rgb(0.95, 0.94, 0.92),
          });
        }
        r.forEach((cell, ci) => {
          page.drawText(cell.slice(0, 24).replace(/[^\x20-\x7E]/g, ' '), {
            x: 36 + ci * colW,
            y,
            size: 9,
            font: ri === 0 ? bold : font,
            color: ri === 0 ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1),
          });
        });
        y -= 20;
      });
    }

    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `${file.name.replace(/\.[^.]+$/, '')}.pdf`
    );
  };

  if (!file) {
    const accept =
      kind === 'docx' ? '.docx' : kind === 'pptx' ? '.pptx' : '.xlsx,.csv';
    return (
      <ToolFileDrop
        accept={accept}
        label={`Drop a ${kind.toUpperCase()} file to convert to PDF locally`}
        hint="Parses OpenXML archives right in your browser with JSZip + pdf-lib"
        onFiles={(fs) => void parseFile(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {status || file.name}
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void exportPdf()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setPreviewBlocks([]);
              setSlides([]);
              setRows([]);
            }}
            className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
          >
            New File
          </button>
        </div>
      </div>

      {kind === 'docx' && previewBlocks.length > 0 && (
        <div className="rounded bg-white text-[#181817] p-5 max-h-72 overflow-y-auto space-y-2 text-xs">
          {previewBlocks.slice(0, 30).map((b, i) => (
            <p key={i}>{b}</p>
          ))}
        </div>
      )}

      {kind === 'pptx' && slides.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto">
          {slides.map((s, i) => (
            <div key={i} className="rounded border border-[var(--border-plate)] bg-white text-[#181817] p-3 space-y-1">
              <div className="font-bold text-xs">
                Slide {i + 1}: {s.title}
              </div>
              <ul className="list-disc pl-4 text-[11px] text-neutral-600">
                {s.bullets.slice(0, 4).map((b, bi) => (
                  <li key={bi}>{b}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {kind === 'xlsx' && rows.length > 0 && (
        <div className="rounded border border-[var(--border-plate)] bg-white text-[#181817] overflow-auto max-h-72">
          <table className="w-full text-left text-xs">
            <tbody>
              {rows.slice(0, 30).map((r, ri) => (
                <tr key={ri} className={ri === 0 ? 'bg-neutral-900 text-white font-semibold' : 'border-t'}>
                  {r.map((c, ci) => (
                    <td key={ci} className="px-3 py-1.5">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. PDF TO HTML ---------------- */
export const PdfToHtmlTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [html, setHtml] = useState('');

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const pages = await extractPdfText(buf);
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const body = pages
      .map(
        (p) =>
          `  <section data-page="${p.pageNumber}">\n    <h2>Page ${p.pageNumber}</h2>\n    <p>${esc(p.text).replace(/\n+/g, '</p>\n    <p>')}</p>\n  </section>`
      )
      .join('\n');
    setHtml(`<!doctype html>\n<html lang="en">\n<head>\n  <meta charset="utf-8" />\n  <title>${esc(f.name)}</title>\n</head>\n<body>\n${body}\n</body>\n</html>`);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to convert text layers into semantic HTML"
        hint="Generates clean <section>, <h2>, and <p> markup locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={() =>
            downloadBlob(
              new Blob([html], { type: 'text/html' }),
              `${file.name.replace(/\.pdf$/i, '')}.html`
            )
          }
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download .html
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setHtml('');
          }}
          className="glass-pill rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      <textarea
        readOnly
        rows={14}
        value={html}
        className="glass-recessed w-full rounded-md p-4 font-mono text-xs focus:outline-none"
      />
    </div>
  );
};

/* ---------------- 3. LATEX EDITOR TO PDF ---------------- */
type KatexModule = typeof import('katex').default;

function compileSimpleLatexToHtml(tex: string, katex?: KatexModule | null): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const unescMath = (s: string) =>
    s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

  const placeholders: string[] = [];
  const stash = (html: string) => {
    const idx = placeholders.length;
    placeholders.push(html);
    return `@@LATEX_MATH_${idx}@@`;
  };

  let secCount = 0;
  let subCount = 0;
  let body = esc(tex);

  // Render $$...$$ display math first, then $...$ inline math
  body = body.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr: string) => {
    const raw = unescMath(expr.trim());
    if (katex) {
      return stash(
        `<div class="latex-math-block" style="text-align:center;margin:14px 0;overflow-x:auto;">${katex.renderToString(raw, { displayMode: true, throwOnError: false, strict: false })}</div>`
      );
    }
    return stash(
      `<div style="font-family:serif;font-style:italic;text-align:center;margin:12px 0;padding:8px;background:#f7f7f5;border-radius:4px;">${esc(raw)}</div>`
    );
  });

  body = body.replace(/\$([^$\n]+?)\$/g, (_m, expr: string) => {
    const raw = unescMath(expr.trim());
    if (katex) {
      return stash(
        katex.renderToString(raw, { displayMode: false, throwOnError: false, strict: false })
      );
    }
    return stash(`<span style="font-family:serif;font-style:italic;">${esc(raw)}</span>`);
  });

  body = body
    .replace(/\\documentclass(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\usepackage(\[[^\]]*\])?\{[^}]*\}/g, '')
    .replace(/\\begin\{document\}/g, '')
    .replace(/\\end\{document\}/g, '')
    .replace(/\\maketitle/g, '')
    .replace(/\\title\{([^}]*)\}/g, '<h1 style="font-size:22px;font-weight:700;margin:0 0 4px;">$1</h1>')
    .replace(/\\author\{([^}]*)\}/g, '<p style="color:#666;font-size:13px;margin:0 0 14px;">Author: $1</p>')
    .replace(/\\section(\*?)\{([^}]*)\}/g, (_m, star: string, title: string) => {
      if (star === '*') return `<h2 style="font-size:17px;font-weight:700;margin:18px 0 6px;border-bottom:1px solid #e5e5e3;padding-bottom:3px;">${title}</h2>`;
      secCount += 1;
      subCount = 0;
      return `<h2 style="font-size:17px;font-weight:700;margin:18px 0 6px;border-bottom:1px solid #e5e5e3;padding-bottom:3px;">${secCount}. ${title}</h2>`;
    })
    .replace(/\\subsection(\*?)\{([^}]*)\}/g, (_m, star: string, title: string) => {
      if (star === '*') return `<h3 style="font-size:14px;font-weight:700;margin:12px 0 4px;">${title}</h3>`;
      subCount += 1;
      return `<h3 style="font-size:14px;font-weight:700;margin:12px 0 4px;">${secCount}.${subCount} ${title}</h3>`;
    })
    .replace(/\\textbf\{([^}]*)\}/g, '<strong>$1</strong>')
    .replace(/\\emph\{([^}]*)\}/g, '<em>$1</em>')
    .replace(/\\textit\{([^}]*)\}/g, '<em>$1</em>')
    .replace(/\\texttt\{([^}]*)\}/g, '<code style="font-family:monospace;font-size:0.9em;background:#f4f4f2;padding:1px 4px;border-radius:3px;">$1</code>')
    .replace(/\\begin\{itemize\}([\s\S]*?)\\end\{itemize\}/g, (_m, inner: string) => {
      const items = inner
        .split(/\\item\s+/)
        .map((it) => it.trim())
        .filter(Boolean)
        .map((it) => `<li style="margin:3px 0;">${it}</li>`)
        .join('');
      return `<ul style="list-style-type:disc;padding-left:22px;margin:8px 0;">${items}</ul>`;
    })
    .replace(/\\begin\{enumerate\}([\s\S]*?)\\end\{enumerate\}/g, (_m, inner: string) => {
      const items = inner
        .split(/\\item\s+/)
        .map((it) => it.trim())
        .filter(Boolean)
        .map((it) => `<li style="margin:3px 0;">${it}</li>`)
        .join('');
      return `<ol style="list-style-type:decimal;padding-left:22px;margin:8px 0;">${items}</ol>`;
    });

  let html = body
    .split(/\r?\n\r?\n/)
    .map((p) => {
      const trimmed = p.trim();
      if (!trimmed) return '';
      if (trimmed.startsWith('<') || /^@@LATEX_MATH_\d+@@$/.test(trimmed)) return trimmed;
      return `<p style="margin:8px 0;line-height:1.6;">${trimmed.replace(/\n/g, '<br/>')}</p>`;
    })
    .filter(Boolean)
    .join('\n');

  html = html.replace(/@@LATEX_MATH_(\d+)@@/g, (_m, idx) => placeholders[Number(idx)] ?? '');
  return html;
}

export const LatexEditorTool: React.FC = () => {
  const [katexMod, setKatexMod] = useState<KatexModule | null>(null);
  const [tex, setTex] = useState(`\\documentclass{article}
\\title{Local Typesetting Note}
\\author{Jellykit Workbench}
\\begin{document}
\\maketitle

\\section{Introduction}
Write structured \\textbf{LaTeX} sections, \\emph{emphasis}, lists, and math expressions like $E = mc^2$ completely offline.

\\section{Key Points}
\\begin{itemize}
\\item Zero server compilation needed
\\item Instant print-ready PDF export
\\end{itemize}

$$\\int_{0}^{\\infty} e^{-x^2} dx = \\frac{\\sqrt{\\pi}}{2}$$
\\end{document}`);

  useEffect(() => {
    let active = true;
    void Promise.all([import('katex'), import('katex/dist/katex.min.css')]).then(([mod]) => {
      if (active) setKatexMod(() => mod.default);
    });
    return () => {
      active = false;
    };
  }, []);

  const previewHtml = compileSimpleLatexToHtml(tex, katexMod);

  const exportPdf = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    const headStyles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((el) => el.outerHTML)
      .join('\n');
    doc.open();
    doc.write(`<!doctype html><html><head><title>LaTeX Document</title>${headStyles}<style>
      body { font-family: Georgia, "Times New Roman", serif; color: #181817; background: #fff; padding: 40px; line-height: 1.65; max-width: 720px; margin: 0 auto; }
      h1 { font-size: 26px; margin-bottom: 4px; }
      h2 { font-size: 18px; margin-top: 22px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
      ul { list-style-type: disc; padding-left: 22px; }
      ol { list-style-type: decimal; padding-left: 22px; }
    </style></head><body>${previewHtml}</body></html>`);
    doc.close();
    iframe.contentWindow?.focus();
    setTimeout(() => {
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 1500);
    }, 200);
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={exportPdf}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Printer className="h-3.5 w-3.5" />
          Compile & Print PDF
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          id="latex-source"
          name="latex-source"
          value={tex}
          onChange={(e) => setTex(e.target.value)}
          rows={16}
          spellCheck={false}
          className="glass-recessed rounded-md p-4 font-mono text-xs leading-relaxed focus:outline-none"
        />
        <div
          className="rounded-md bg-white text-[#181817] border border-[var(--border-plate)] p-6 overflow-y-auto max-h-[400px] space-y-2 text-sm"
          style={{ fontFamily: 'Georgia, serif' }}
          dangerouslySetInnerHTML={{ __html: previewHtml }}
        />
      </div>
    </div>
  );
};
