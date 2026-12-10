import React, { useState, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import {
  Download,
  Copy,
  Check,
  ArrowUp,
  ArrowDown,
  Trash2,
  Printer,
  Image as ImageIcon,
} from 'lucide-react';
import { ToolFileDrop, downloadBlob, loadImageFromFile, canvasToBlob } from './toolUtils';
import {
  canvasToDataBlob,
  extractPdfText,
  loadPdfJsDoc,
  renderPageToCanvas,
} from './pdfEngine';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- PDF TO IMAGES ---------------- */
interface RenderedExport {
  pageNumber: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
}

export const PdfToImagesTool: React.FC<{
  defaultFormat?: 'image/png' | 'image/jpeg' | 'image/webp';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultFormat = 'image/png', initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(defaultFormat);
  const [scale, setScale] = useState(2);
  const [pages, setPages] = useState<RenderedExport[]>([]);
  const [busy, setBusy] = useState(false);

  const renderPages = async (
    buf: Uint8Array,
    fmt: 'image/png' | 'image/jpeg' | 'image/webp',
    sc: number
  ) => {
    setBusy(true);
    try {
      const doc = await loadPdfJsDoc(buf);
      const next: RenderedExport[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        const canvas = await renderPageToCanvas(doc, i, sc);
        const blob = await canvasToDataBlob(canvas, fmt, 0.92);
        next.push({
          pageNumber: i,
          url: URL.createObjectURL(blob),
          blob,
          width: canvas.width,
          height: canvas.height,
        });
      }
      await doc.cleanup();
      setPages((prev) => {
        prev.forEach((p) => URL.revokeObjectURL(p.url));
        return next;
      });
    } finally {
      setBusy(false);
    }
  };

  const loadFile = async (f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    setFile(f);
    setBytes(buf);
    await renderPages(buf, format, scale);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    setFormat(defaultFormat);
    if (bytes) void renderPages(bytes, defaultFormat, scale);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultFormat]);

  if (!file || !bytes) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to export every page as PNG, JPEG, or WebP"
        hint="Renders crisp high-DPI page images locally via PDF.js"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  const ext = format.split('/')[1];

  const downloadAllZip = async () => {
    const zip = new JSZip();
    const base = file.name.replace(/\.pdf$/i, '');
    for (const p of pages) {
      zip.file(`${base}-page-${String(p.pageNumber).padStart(3, '0')}.${ext}`, p.blob);
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `${base}-images.zip`);
  };

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={format}
            onChange={(e) => {
              const fmt = e.target.value as 'image/png' | 'image/jpeg' | 'image/webp';
              setFormat(fmt);
              void renderPages(bytes, fmt, scale);
            }}
            className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium bg-transparent focus:outline-none"
          >
            <option value="image/png" className="bg-[var(--surface-plate)]">PNG</option>
            <option value="image/jpeg" className="bg-[var(--surface-plate)]">JPEG</option>
            <option value="image/webp" className="bg-[var(--surface-plate)]">WebP</option>
          </select>

          <select
            value={scale}
            onChange={(e) => {
              const sc = Number(e.target.value);
              setScale(sc);
              void renderPages(bytes, format, sc);
            }}
            className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium bg-transparent focus:outline-none"
          >
            <option value={1} className="bg-[var(--surface-plate)]">1x (72 DPI)</option>
            <option value={1.5} className="bg-[var(--surface-plate)]">1.5x (108 DPI)</option>
            <option value={2} className="bg-[var(--surface-plate)]">2x (144 DPI)</option>
            <option value={3} className="bg-[var(--surface-plate)]">3x (216 DPI)</option>
          </select>

          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {busy ? 'RENDERING...' : `${pages.length} PAGES`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={busy || pages.length === 0}
            onClick={() => void downloadAllZip()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download All (.zip)
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setBytes(null);
              setPages([]);
            }}
            className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
          >
            New PDF
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {pages.map((p) => (
          <div key={p.pageNumber} className="glass-panel rounded-md p-3 space-y-2.5">
            <div className="glass-recessed rounded p-2 flex items-center justify-center aspect-[3/4] overflow-hidden">
              <img
                src={p.url}
                alt={`Page ${p.pageNumber}`}
                className="max-h-full max-w-full object-contain"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="font-mono text-[11px] text-[var(--text-muted)]">
                P{String(p.pageNumber).padStart(2, '0')} · {p.width}×{p.height} ·{' '}
                {formatBytes(p.blob.size)}
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    p.blob,
                    `${file.name.replace(/\.pdf$/i, '')}-p${p.pageNumber}.${ext}`
                  )
                }
                className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-medium"
              >
                <Download className="h-3 w-3" />
                {ext.toUpperCase()}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- IMAGES TO PDF ---------------- */
export const ImagesToPdfTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [pageSize, setPageSize] = useState<'fit' | 'a4' | 'letter'>('a4');
  const [margin, setMargin] = useState(24);
  const [busy, setBusy] = useState(false);

  const addImages = (incoming: File[]) => {
    const imgs = incoming.filter((f) => f.type.startsWith('image/'));
    imgs.forEach(onRecordFile);
    setFiles((prev) => [...prev, ...imgs]);
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) {
      addImages(initialPayload.files);
    } else if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      addImages([initialPayload.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const move = (idx: number, dir: -1 | 1) => {
    const next = idx + dir;
    if (next < 0 || next >= files.length) return;
    const copy = [...files];
    [copy[idx], copy[next]] = [copy[next], copy[idx]];
    setFiles(copy);
  };

  const buildPdf = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.create();
      for (const f of files) {
        const imgEl = await loadImageFromFile(f);
        const canvas = document.createElement('canvas');
        canvas.width = imgEl.naturalWidth;
        canvas.height = imgEl.naturalHeight;
        canvas.getContext('2d')?.drawImage(imgEl, 0, 0);

        const isPng = f.type === 'image/png';
        const blob = await canvasToBlob(canvas, isPng ? 'image/png' : 'image/jpeg', 0.92);
        const bytes = await blob.arrayBuffer();
        const embedded = isPng ? await doc.embedPng(bytes) : await doc.embedJpg(bytes);

        const iw = embedded.width;
        const ih = embedded.height;

        if (pageSize === 'fit') {
          const page = doc.addPage([iw + margin * 2, ih + margin * 2]);
          page.drawImage(embedded, { x: margin, y: margin, width: iw, height: ih });
        } else {
          const [baseW, baseH] = pageSize === 'a4' ? [595.28, 841.89] : [612, 792];
          const landscape = iw > ih;
          const pw = landscape ? baseH : baseW;
          const ph = landscape ? baseW : baseH;
          const page = doc.addPage([pw, ph]);
          const maxW = Math.max(20, pw - margin * 2);
          const maxH = Math.max(20, ph - margin * 2);
          const scale = Math.min(maxW / iw, maxH / ih);
          const dw = iw * scale;
          const dh = ih * scale;
          page.drawImage(embedded, {
            x: (pw - dw) / 2,
            y: (ph - dh) / 2,
            width: dw,
            height: dh,
          });
        }
      }
      const out = await doc.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), 'images-bundle.pdf');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="image/*"
        multiple
        label="Drop PNG, JPEG, or WebP images to combine into a PDF"
        hint="Arrange order, choose page size & margins, and build locally"
        onFiles={addImages}
      />

      {files.length > 0 && (
        <div className="glass-recessed rounded-md p-4 space-y-4">
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {files.map((f, idx) => (
              <div
                key={`${f.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded bg-[var(--surface-plate)] border border-[var(--border-plate)] px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ImageIcon className="h-4 w-4 text-[var(--text-muted)] shrink-0" />
                  <span className="truncate text-xs font-medium">{f.name}</span>
                  <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">
                    {formatBytes(f.size)}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => move(idx, -1)} className="p-1">
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button type="button" onClick={() => move(idx, 1)} className="p-1">
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setFiles((p) => p.filter((_, i) => i !== idx))}
                    className="p-1 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={pageSize}
              onChange={(e) => setPageSize(e.target.value as 'fit' | 'a4' | 'letter')}
              className="glass-pill rounded-md px-3 py-2 text-xs font-medium bg-transparent focus:outline-none"
            >
              <option value="a4" className="bg-[var(--surface-plate)]">A4 (Auto-rotate)</option>
              <option value="letter" className="bg-[var(--surface-plate)]">US Letter (Auto-rotate)</option>
              <option value="fit" className="bg-[var(--surface-plate)]">Fit to Image</option>
            </select>

            <select
              value={margin}
              onChange={(e) => setMargin(Number(e.target.value))}
              className="glass-pill rounded-md px-3 py-2 text-xs font-medium bg-transparent focus:outline-none"
            >
              <option value={0} className="bg-[var(--surface-plate)]">No margin</option>
              <option value={24} className="bg-[var(--surface-plate)]">Normal margin (24pt)</option>
              <option value={48} className="bg-[var(--surface-plate)]">Wide margin (48pt)</option>
            </select>

            <button
              type="button"
              disabled={busy}
              onClick={() => void buildPdf()}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {busy ? 'Building PDF...' : `Create PDF (${files.length})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- PDF TO TEXT ---------------- */
export const PdfToTextTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [pages, setPages] = useState<{ pageNumber: number; text: string }[]>([]);
  const [copied, setCopied] = useState(false);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const extracted = await extractPdfText(buf);
    setPages(extracted);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to extract all text locally"
        hint="Reads embedded text layers page-by-page via PDF.js"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  const combined = pages
    .map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`)
    .join('\n\n');
  const wordCount = combined.trim() ? combined.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {pages.length} PAGES · {wordCount} WORDS
        </span>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(combined);
              setCopied(true);
              setTimeout(() => setCopied(false), 1400);
            }}
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-[var(--led-green)]" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy All'}
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                new Blob([combined], { type: 'text/plain' }),
                `${file.name.replace(/\.pdf$/i, '')}.txt`
              )
            }
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download .txt
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setPages([]);
            }}
            className="glass-pill rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)]"
          >
            New PDF
          </button>
        </div>
      </div>

      <textarea
        readOnly
        value={combined}
        rows={16}
        className="glass-recessed w-full rounded-md p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
};

/* ---------------- MARKDOWN / HTML TO PDF ---------------- */
function simpleMarkdownToHtml(md: string): string {
  const esc = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return md
    .split(/\r?\n\r?\n/)
    .map((block) => {
      const b = block.trim();
      if (b.startsWith('# ')) return `<h1>${esc(b.slice(2))}</h1>`;
      if (b.startsWith('## ')) return `<h2>${esc(b.slice(3))}</h2>`;
      if (b.startsWith('### ')) return `<h3>${esc(b.slice(4))}</h3>`;
      if (b.startsWith('- ')) {
        const items = b
          .split(/\r?\n/)
          .map((l) => `<li>${esc(l.replace(/^- /, ''))}</li>`)
          .join('');
        return `<ul>${items}</ul>`;
      }
      return `<p>${esc(b).replace(/\n/g, '<br/>')}</p>`;
    })
    .join('\n');
}

export const HtmlToPdfTool: React.FC<{ defaultMode?: 'markdown' | 'html' }> = ({
  defaultMode = 'markdown',
}) => {
  const [mode, setMode] = useState<'markdown' | 'html'>(defaultMode);
  const [source, setSource] = useState(
    defaultMode === 'html'
      ? `<h1>Project Specification</h1>\n<p>Generated locally in Jellykit with zero server uploads.</p>\n<ul><li>Offline PDF print layout</li><li>Clean vector typography</li></ul>`
      : `# Project Specification\n\nGenerated locally inside Jellykit with zero server uploads.\n\n## Key Guarantees\n\n- Client-side rendering\n- Crisp vector typography\n- Instant Save-as-PDF export`
  );

  const renderedHtml = mode === 'html' ? source : simpleMarkdownToHtml(source);

  const printDocument = () => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    doc.open();
    doc.write(`<!doctype html><html><head><title>Jellykit Document</title><style>
      body { font-family: -apple-system, Inter, sans-serif; color: #181817; padding: 36px; line-height: 1.6; max-width: 720px; margin: 0 auto; }
      h1 { font-size: 26px; margin-bottom: 12px; }
      h2 { font-size: 19px; margin-top: 22px; }
      ul { padding-left: 20px; }
    </style></head><body>${renderedHtml}</body></html>`);
    doc.close();
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    setTimeout(() => iframe.remove(), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {(['markdown', 'html'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-md px-3 py-1.5 font-mono text-[11px] font-semibold uppercase ${
                mode === m ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={printDocument}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Printer className="h-3.5 w-3.5" />
          Export / Print PDF
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={source}
          onChange={(e) => setSource(e.target.value)}
          rows={15}
          spellCheck={false}
          className="glass-recessed rounded-md p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none"
        />
        <div
          className="rounded-md bg-white text-[#181817] border border-[var(--border-plate)] p-6 prose prose-sm max-w-none overflow-y-auto max-h-[380px] space-y-3"
          dangerouslySetInnerHTML={{ __html: renderedHtml }}
        />
      </div>
    </div>
  );
};
