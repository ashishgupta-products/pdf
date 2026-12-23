import React, { useState, useEffect, useRef, useMemo } from 'react';
import { PDFDocument, StandardFonts, rgb, PDFTextField, PDFCheckBox } from 'pdf-lib';
import QRCode from 'qrcode';
import { Download, Search, ArrowLeft, ArrowRight } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import {
  buildPdfFromCanvases,
  extractPdfText,
  inspectPdfDetails,
  loadPdfJsDoc,
  renderPageToCanvas,
} from './pdfEngine';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- 1. COMPARE TWO PDFS (VISUAL DIFF) ---------------- */
export const PdfCompareTool: React.FC<{ onRecordFile: (file: File) => void }> = ({
  onRecordFile,
}) => {
  const [bytesA, setBytesA] = useState<Uint8Array | null>(null);
  const [bytesB, setBytesB] = useState<Uint8Array | null>(null);
  const [nameA, setNameA] = useState('');
  const [nameB, setNameB] = useState('');
  const [pageNum, setPageNum] = useState(1);
  const [maxPages, setMaxPages] = useState(1);
  const [diffPct, setDiffPct] = useState<number | null>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement>(null);

  const loadSide = async (side: 'A' | 'B', f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const doc = await loadPdfJsDoc(buf);
    const count = doc.numPages;
    await doc.cleanup();
    if (side === 'A') {
      setBytesA(buf);
      setNameA(f.name);
    } else {
      setBytesB(buf);
      setNameB(f.name);
    }
    setMaxPages((prev) => Math.max(prev, count));
    setPageNum(1);
  };

  useEffect(() => {
    if (!bytesA || !bytesB || !diffCanvasRef.current) return;
    let cancelled = false;
    void (async () => {
      const [docA, docB] = await Promise.all([loadPdfJsDoc(bytesA), loadPdfJsDoc(bytesB)]);
      const pA = pageNum <= docA.numPages ? await renderPageToCanvas(docA, pageNum, 1.1) : null;
      const pB = pageNum <= docB.numPages ? await renderPageToCanvas(docB, pageNum, 1.1) : null;
      await Promise.all([docA.cleanup(), docB.cleanup()]);
      if (cancelled || !diffCanvasRef.current) return;

      const w = Math.max(pA?.width ?? 1, pB?.width ?? 1);
      const h = Math.max(pA?.height ?? 1, pB?.height ?? 1);
      const out = diffCanvasRef.current;
      out.width = w;
      out.height = h;
      const ctx = out.getContext('2d');
      if (!ctx) return;

      const ctxA = pA?.getContext('2d');
      const ctxB = pB?.getContext('2d');
      const dataA = pA && ctxA ? ctxA.getImageData(0, 0, pA.width, pA.height) : null;
      const dataB = pB && ctxB ? ctxB.getImageData(0, 0, pB.width, pB.height) : null;
      const diffImg = ctx.createImageData(w, h);
      let changed = 0;

      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const inA = pA && x < pA.width && y < pA.height && dataA;
          const inB = pB && x < pB.width && y < pB.height && dataB;
          const ia = inA ? (y * pA.width + x) * 4 : -1;
          const ib = inB ? (y * pB.width + x) * 4 : -1;

          const rA = ia >= 0 ? dataA!.data[ia] : 255;
          const gA = ia >= 0 ? dataA!.data[ia + 1] : 255;
          const bA = ia >= 0 ? dataA!.data[ia + 2] : 255;
          const rB = ib >= 0 ? dataB!.data[ib] : 255;
          const gB = ib >= 0 ? dataB!.data[ib + 1] : 255;
          const bB = ib >= 0 ? dataB!.data[ib + 2] : 255;

          const delta = Math.abs(rA - rB) + Math.abs(gA - gB) + Math.abs(bA - bB);
          if (delta > 35) {
            changed++;
            diffImg.data[i] = 235;
            diffImg.data[i + 1] = 82;
            diffImg.data[i + 2] = 25;
            diffImg.data[i + 3] = 255;
          } else {
            const muted = Math.round((rB + gB + bB) / 3);
            const faded = Math.min(255, Math.round(muted * 0.35 + 165));
            diffImg.data[i] = faded;
            diffImg.data[i + 1] = faded;
            diffImg.data[i + 2] = faded;
            diffImg.data[i + 3] = 255;
          }
        }
      }
      ctx.putImageData(diffImg, 0, 0);
      setDiffPct(Number(((changed / (w * h)) * 100).toFixed(2)));
    })();
    return () => {
      cancelled = true;
    };
  }, [bytesA, bytesB, pageNum]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ToolFileDrop
          accept="application/pdf,.pdf"
          label={nameA ? `Original: ${nameA}` : 'Drop Original PDF (A)'}
          hint="Baseline document"
          onFiles={(fs) => void loadSide('A', fs[0])}
        />
        <ToolFileDrop
          accept="application/pdf,.pdf"
          label={nameB ? `Revised: ${nameB}` : 'Drop Revised PDF (B)'}
          hint="Updated document"
          onFiles={(fs) => void loadSide('B', fs[0])}
        />
      </div>

      {bytesA && bytesB && (
        <div className="glass-recessed rounded-md p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => p - 1)}
                className="glass-pill rounded p-1.5 disabled:opacity-40"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-xs">
                PAGE {pageNum} / {maxPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= maxPages}
                onClick={() => setPageNum((p) => p + 1)}
                className="glass-pill rounded p-1.5 disabled:opacity-40"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
            <span className="font-mono text-xs font-semibold text-[var(--accent)]">
              {diffPct !== null ? `${diffPct}% PIXELS CHANGED` : 'COMPARING...'}
            </span>
          </div>

          <div className="flex justify-center overflow-auto max-h-[520px]">
            <canvas
              ref={diffCanvasRef}
              className="rounded border border-[var(--border-plate)] bg-white max-w-full h-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. DARK MODE / INVERT PDF ---------------- */
export const PdfDarkInvertTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    try {
      const doc = await loadPdfJsDoc(bytes);
      const canvases: HTMLCanvasElement[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const c = await renderPageToCanvas(doc, i, 1.7);
        const ctx = c.getContext('2d');
        if (ctx) {
          const img = ctx.getImageData(0, 0, c.width, c.height);
          const d = img.data;
          for (let j = 0; j < d.length; j += 4) {
            d[j] = Math.max(18, 255 - d[j]);
            d[j + 1] = Math.max(18, 255 - d[j + 1]);
            d[j + 2] = Math.max(18, 255 - d[j + 2]);
          }
          ctx.putImageData(img, 0, 0);
        }
        canvases.push(c);
      }
      await doc.cleanup();
      const out = await buildPdfFromCanvases(canvases, 0.88);
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `dark-${file.name}`
      );
      setStatus(`Converted ${canvases.length} pages to Dark Mode PDF.`);
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to invert into comfortable Dark Mode"
        hint="Inverts page luminance for low-light reading · Runs locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="text-xs text-[var(--text-secondary)]">
        Loaded: <strong className="text-[var(--text-primary)]">{file.name}</strong>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          {busy ? 'Inverting...' : 'Create Dark Mode PDF'}
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 3. REPAIR PDF & PDF FORM FILLER ---------------- */
export const PdfRepairTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const repairFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBusy(true);
    setStatus(null);
    const buf = new Uint8Array(await f.arrayBuffer());
    try {
      const doc = await PDFDocument.load(buf, {
        ignoreEncryption: true,
        throwOnInvalidObject: false,
      });
      const out = await doc.save({ useObjectStreams: false });
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `repaired-${f.name}`
      );
      setStatus(`Rebuilt XRef table & structure (${doc.getPageCount()} pages).`);
    } catch {
      try {
        const jsDoc = await loadPdfJsDoc(buf);
        const canvases: HTMLCanvasElement[] = [];
        for (let i = 1; i <= jsDoc.numPages; i++) {
          canvases.push(await renderPageToCanvas(jsDoc, i, 1.8));
        }
        await jsDoc.cleanup();
        const out = await buildPdfFromCanvases(canvases, 0.9);
        downloadBlob(
          new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
          `rescued-${f.name}`
        );
        setStatus(`Rescued ${canvases.length} pages via PDF.js raster fallback.`);
      } catch {
        setStatus('Could not parse or rescue this file.');
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void repairFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={file ? `Loaded: ${file.name}` : 'Drop a damaged or quirky PDF to rebuild & repair'}
        hint="Reconstructs XRef tables via pdf-lib with PDF.js visual rescue fallback"
        onFiles={(fs) => void repairFile(fs[0])}
      />
      {busy && <p className="font-mono text-xs text-[var(--text-muted)]">REPAIRING...</p>}
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

interface FormFieldEntry {
  name: string;
  kind: 'text' | 'checkbox' | 'other';
  textVal: string;
  checked: boolean;
}

export const PdfFormTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [fields, setFields] = useState<FormFieldEntry[]>([]);
  const [flatten, setFlatten] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    setBytes(buf);
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    const form = doc.getForm();
    const list: FormFieldEntry[] = form.getFields().map((field) => {
      if (field instanceof PDFTextField) {
        return { name: field.getName(), kind: 'text', textVal: field.getText() ?? '', checked: false };
      }
      if (field instanceof PDFCheckBox) {
        return { name: field.getName(), kind: 'checkbox', textVal: '', checked: field.isChecked() };
      }
      return { name: field.getName(), kind: 'other', textVal: '', checked: false };
    });
    setFields(list);
    setStatus(list.length === 0 ? 'No interactive AcroForm fields found in this PDF.' : null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const exportFilled = async () => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    const form = doc.getForm();
    for (const entry of fields) {
      try {
        if (entry.kind === 'text') {
          form.getTextField(entry.name).setText(entry.textVal);
        } else if (entry.kind === 'checkbox') {
          const cb = form.getCheckBox(entry.name);
          if (entry.checked) cb.check();
          else cb.uncheck();
        }
      } catch {
        // skip unsupported field mutations
      }
    }
    if (flatten) form.flatten();
    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `filled-${file.name}`
    );
    setStatus('Saved filled PDF.');
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF form to inspect & fill AcroForm fields"
        hint="Edit text fields and checkboxes locally, then export or flatten"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      {fields.length > 0 ? (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {fields.map((f, idx) => (
            <div
              key={f.name}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded bg-[var(--surface-plate)] border border-[var(--border-plate)] p-3"
            >
              <span className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {f.name}
              </span>
              {f.kind === 'text' && (
                <input
                  type="text"
                  value={f.textVal}
                  onChange={(e) =>
                    setFields((p) =>
                      p.map((it, i) => (i === idx ? { ...it, textVal: e.target.value } : it))
                    )
                  }
                  className="glass-recessed rounded px-3 py-1.5 text-xs sm:w-64"
                />
              )}
              {f.kind === 'checkbox' && (
                <input
                  type="checkbox"
                  checked={f.checked}
                  onChange={(e) =>
                    setFields((p) =>
                      p.map((it, i) => (i === idx ? { ...it, checked: e.target.checked } : it))
                    )
                  }
                />
              )}
              {f.kind === 'other' && (
                <span className="font-mono text-[10px] text-[var(--text-muted)]">READ-ONLY</span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-[var(--text-muted)]">{status}</p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={flatten}
            onChange={(e) => setFlatten(e.target.checked)}
          />
          Flatten form fields (lock values)
        </label>
        <div className="flex gap-2">
          {fields.length > 0 && (
            <button
              type="button"
              onClick={() => void exportFilled()}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Export Filled PDF
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setBytes(null);
              setFields([]);
            }}
            className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
          >
            New PDF
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. PDF SEARCH, WORD COUNTER, JSON & MARKDOWN EXPORT ---------------- */
export const PdfSearchStatsTool: React.FC<{
  mode: 'search' | 'word-counter' | 'to-json' | 'to-markdown';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<{ pageNumber: number; text: string }[]>([]);
  const [query, setQuery] = useState('');
  const [jsonExport, setJsonExport] = useState('');

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const extracted = await extractPdfText(buf);
    setPages(extracted);
    if (mode === 'to-json') {
      const details = await inspectPdfDetails(buf);
      setJsonExport(
        JSON.stringify(
          {
            fileName: f.name,
            fileSizeBytes: f.size,
            metadata: {
              title: details.title,
              author: details.author,
              subject: details.subject,
              keywords: details.keywords,
              creator: details.creator,
              producer: details.producer,
            },
            pageCount: details.pageCount,
            pages: extracted.map((p, idx) => ({
              ...p,
              dimensionsPt: details.pages[idx],
            })),
          },
          null,
          2
        )
      );
    }
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const stats = useMemo(() => {
    const allText = pages.map((p) => p.text).join(' ');
    const tokens = allText.trim() ? allText.trim().split(/\s+/) : [];
    const freq = new Map<string, number>();
    tokens.forEach((t) => {
      const clean = t.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (clean.length > 3) freq.set(clean, (freq.get(clean) ?? 0) + 1);
    });
    const topWords = Array.from(freq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10);
    return {
      words: tokens.length,
      chars: allText.length,
      readMins: Math.max(1, Math.ceil(tokens.length / 220)),
      topWords,
    };
  }, [pages]);

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return pages
      .map((p) => {
        const idx = p.text.toLowerCase().indexOf(q);
        if (idx === -1) return null;
        const snippet = p.text.slice(Math.max(0, idx - 50), idx + q.length + 70);
        return { pageNumber: p.pageNumber, snippet };
      })
      .filter((x): x is { pageNumber: number; snippet: string } => x !== null);
  }, [pages, query]);

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to search, count words, or convert to JSON / Markdown"
        hint="Extracts text locally via PDF.js"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  const markdownOut = pages
    .map((p) => `## Page ${p.pageNumber}\n\n${p.text}`)
    .join('\n\n---\n\n');

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {file.name} · {pages.length} PAGES
        </span>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setPages([]);
          }}
          className="glass-pill rounded px-3 py-1.5 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>

      {mode === 'search' && (
        <div className="space-y-3">
          <div className="glass-recessed flex items-center gap-2 rounded-md px-3.5 py-2.5">
            <Search className="h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search keyword or phrase across all pages..."
              className="w-full bg-transparent text-xs focus:outline-none"
            />
          </div>
          {query.trim() && (
            <div className="glass-recessed rounded-md divide-y divide-[var(--hairline)]">
              {matches.length === 0 ? (
                <div className="p-4 text-xs text-[var(--text-muted)]">No matches found.</div>
              ) : (
                matches.map((m) => (
                  <div key={m.pageNumber} className="p-3 space-y-1">
                    <div className="font-mono text-[10px] font-semibold text-[var(--accent)]">
                      PAGE {m.pageNumber}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">...{m.snippet}...</p>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {mode === 'word-counter' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Total Words', value: stats.words },
              { label: 'Characters', value: stats.chars },
              { label: 'Avg / Page', value: Math.round(stats.words / Math.max(1, pages.length)) },
              { label: 'Read Time', value: `${stats.readMins} min` },
            ].map((s) => (
              <div key={s.label} className="glass-recessed rounded-md p-3.5">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  {s.label}
                </div>
                <div className="mt-1 font-mono text-lg font-bold">{s.value}</div>
              </div>
            ))}
          </div>
          {stats.topWords.length > 0 && (
            <div className="glass-recessed rounded-md p-4 space-y-2">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Top Terms
              </div>
              <div className="flex flex-wrap gap-2">
                {stats.topWords.map(([w, count]) => (
                  <span
                    key={w}
                    className="rounded bg-[var(--surface-plate)] border border-[var(--border-plate)] px-2.5 py-1 font-mono text-xs"
                  >
                    {w} ({count})
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {(mode === 'to-json' || mode === 'to-markdown') && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                new Blob([mode === 'to-json' ? jsonExport : markdownOut], {
                  type: mode === 'to-json' ? 'application/json' : 'text/markdown',
                }),
                `${file.name.replace(/\.pdf$/i, '')}.${mode === 'to-json' ? 'json' : 'md'}`
              )
            }
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download {mode === 'to-json' ? '.json' : '.md'}
          </button>
          <textarea
            readOnly
            rows={14}
            value={mode === 'to-json' ? jsonExport : markdownOut}
            className="glass-recessed w-full rounded-md p-4 font-mono text-xs focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. TEXT / CSV TO PDF & QR STAMP ON PDF ---------------- */
export const TextCsvToPdfTool: React.FC<{ mode: 'text' | 'csv' }> = ({ mode }) => {
  const [input, setInput] = useState(
    mode === 'csv'
      ? 'Tool,Category,Local,Status\nPhoto Editor,Images,Yes,Ready\nMerge PDF,PDF,Yes,Ready\nCompare PDF,PDF,Yes,Ready'
      : 'Jellykit Local Workbench\n\nPaste plain text, logs, or source code to generate a paginated A4 PDF document locally.'
  );

  const generatePdf = async () => {
    const doc = await PDFDocument.create();
    const font = await doc.embedFont(
      mode === 'csv' ? StandardFonts.Helvetica : StandardFonts.Courier
    );
    const boldFont = await doc.embedFont(StandardFonts.HelveticaBold);
    const pw = 595.28;
    const ph = 841.89;
    const margin = 40;
    const lineH = 15;

    let page = doc.addPage([pw, ph]);
    let y = ph - margin;

    if (mode === 'csv') {
      const rows = input
        .split(/\r?\n/)
        .map((l) => l.split(',').map((c) => c.trim()))
        .filter((r) => r.some(Boolean));
      const cols = Math.max(1, ...rows.map((r) => r.length));
      const colW = (pw - margin * 2) / cols;

      rows.forEach((row, rIdx) => {
        if (y < margin + 20) {
          page = doc.addPage([pw, ph]);
          y = ph - margin;
        }
        if (rIdx === 0 || rIdx % 2 === 1) {
          page.drawRectangle({
            x: margin,
            y: y - 4,
            width: pw - margin * 2,
            height: 18,
            color: rIdx === 0 ? rgb(0.12, 0.12, 0.12) : rgb(0.95, 0.94, 0.92),
          });
        }
        row.forEach((cell, cIdx) => {
          page.drawText(cell.slice(0, 26), {
            x: margin + cIdx * colW + 4,
            y,
            size: 9,
            font: rIdx === 0 ? boldFont : font,
            color: rIdx === 0 ? rgb(1, 1, 1) : rgb(0.1, 0.1, 0.1),
          });
        });
        y -= 20;
      });
    } else {
      const lines = input.split(/\r?\n/);
      for (const rawLine of lines) {
        const chunks = rawLine.match(/.{1,82}/g) ?? [''];
        for (const chunk of chunks) {
          if (y < margin) {
            page = doc.addPage([pw, ph]);
            y = ph - margin;
          }
          page.drawText(chunk, {
            x: margin,
            y,
            size: 10,
            font,
            color: rgb(0.1, 0.1, 0.1),
          });
          y -= lineH;
        }
      }
    }

    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `${mode === 'csv' ? 'table' : 'document'}-jellykit.pdf`
    );
  };

  return (
    <div className="space-y-4">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={12}
        spellCheck={false}
        className="glass-recessed w-full rounded-md p-4 font-mono text-xs leading-relaxed focus:outline-none"
      />
      <button
        type="button"
        onClick={() => void generatePdf()}
        className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
      >
        <Download className="h-3.5 w-3.5" />
        Export {mode === 'csv' ? 'Table PDF' : 'Text PDF'}
      </button>
    </div>
  );
};

export const PdfQrStampTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [qrText, setQrText] = useState('https://simpletoolss.vercel.app/');
  const [corner, setCorner] = useState<'bottom-right' | 'bottom-left' | 'top-right'>('bottom-right');
  const [sizePt, setSizePt] = useState(64);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const stamp = async () => {
    if (!bytes || !file) return;
    const dataUrl = await QRCode.toDataURL(qrText || ' ', { width: 256, margin: 1 });
    const pngBytes = await fetch(dataUrl).then((r) => r.arrayBuffer());
    const doc = await PDFDocument.load(bytes);
    const img = await doc.embedPng(pngBytes);

    doc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      const pad = 24;
      const x = corner === 'bottom-left' ? pad : width - sizePt - pad;
      const y = corner === 'top-right' ? height - sizePt - pad : pad;
      page.drawImage(img, { x, y, width: sizePt, height: sizePt });
    });

    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `qr-${file.name}`
    );
    setStatus(`Stamped QR code across ${doc.getPageCount()} pages.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to stamp a QR code onto every page"
        hint="Embeds crisp vector/PNG QR code locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <label className="sm:col-span-2 space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            QR URL or Text
          </span>
          <input
            type="text"
            value={qrText}
            onChange={(e) => setQrText(e.target.value)}
            className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Corner
          </span>
          <select
            value={corner}
            onChange={(e) =>
              setCorner(e.target.value as 'bottom-right' | 'bottom-left' | 'top-right')
            }
            className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
          >
            <option value="bottom-right" className="bg-[var(--surface-plate)]">Bottom Right</option>
            <option value="bottom-left" className="bg-[var(--surface-plate)]">Bottom Left</option>
            <option value="top-right" className="bg-[var(--surface-plate)]">Top Right</option>
          </select>
        </label>
      </div>

      <label className="block space-y-1">
        <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
          QR Size ({sizePt}pt)
        </span>
        <input
          type="range"
          min={36}
          max={140}
          value={sizePt}
          onChange={(e) => setSizePt(Number(e.target.value))}
          className="w-full"
        />
      </label>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void stamp()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Stamp QR & Download PDF
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};
