import React, { useState, useEffect, useRef } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  RotateCw,
  Trash2,
  CopyPlus,
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  Download,
  ZoomIn,
  ZoomOut,
  Plus,
  Printer,
  CheckSquare,
  Square,
  Eraser,
} from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import {
  inspectPdfDetails,
  loadPdfJsDoc,
  renderAllThumbnails,
  renderPageToCanvas,
  type PdfInspection,
} from './pdfEngine';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- PDF VIEWER ---------------- */
export const PdfViewerTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [zoom, setZoom] = useState(1.25);
  const [thumbs, setThumbs] = useState<{ pageNumber: number; dataUrl: string }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = async (f: File) => {
    setError(null);
    onRecordFile(f);
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const doc = await loadPdfJsDoc(buf);
      setFile(f);
      setBytes(buf);
      setNumPages(doc.numPages);
      setPageNum(1);
      await doc.cleanup();
      const t = await renderAllThumbnails(buf, 140);
      setThumbs(t);
    } catch {
      setError('Unable to open this PDF file.');
    }
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!bytes || !canvasRef.current) return;
    let cancelled = false;
    void (async () => {
      const doc = await loadPdfJsDoc(bytes);
      const rendered = await renderPageToCanvas(doc, pageNum, zoom);
      await doc.cleanup();
      if (cancelled || !canvasRef.current) return;
      const target = canvasRef.current;
      target.width = rendered.width;
      target.height = rendered.height;
      const ctx = target.getContext('2d');
      ctx?.drawImage(rendered, 0, 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [bytes, pageNum, zoom]);

  if (!file || !bytes) {
    return (
      <div className="space-y-3">
        <ToolFileDrop
          accept="application/pdf,.pdf"
          label="Drop a PDF to view locally"
          hint="High-DPI page rendering via Mozilla PDF.js · Zero uploads"
          onFiles={(fs) => void loadFile(fs[0])}
        />
        {error && <p className="text-xs text-[var(--accent)]">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="glass-recessed rounded-md px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="glass-pill rounded px-2.5 py-1.5 text-xs disabled:opacity-40"
            aria-label="Previous page"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs tabular-nums text-[var(--text-primary)]">
            {String(pageNum).padStart(2, '0')} / {String(numPages).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            className="glass-pill rounded px-2.5 py-1.5 text-xs disabled:opacity-40"
            aria-label="Next page"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            className="glass-pill rounded p-1.5"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs tabular-nums w-12 text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            className="glass-pill rounded p-1.5"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs"
          >
            <Printer className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Print</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setBytes(null);
              setThumbs([]);
            }}
            className="glass-pill rounded px-2.5 py-1.5 text-xs text-[var(--text-secondary)]"
          >
            Open another
          </button>
        </div>
      </div>

      {/* Viewer Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-3 glass-recessed rounded-md p-2.5 max-h-[560px] overflow-y-auto space-y-2 no-print">
          {thumbs.map((t) => (
            <button
              key={t.pageNumber}
              type="button"
              onClick={() => setPageNum(t.pageNumber)}
              className={`w-full rounded p-2 text-left transition border ${
                pageNum === t.pageNumber
                  ? 'border-[var(--accent)] bg-[var(--surface-plate)]'
                  : 'border-transparent hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <img
                src={t.dataUrl}
                alt={`Page ${t.pageNumber}`}
                className="w-full rounded border border-[var(--border-plate)]"
              />
              <div className="mt-1 text-center font-mono text-[10px] text-[var(--text-muted)]">
                PAGE {t.pageNumber}
              </div>
            </button>
          ))}
        </div>

        <div className="lg:col-span-9 glass-recessed rounded-md p-4 overflow-auto max-h-[560px] flex justify-center items-start">
          <canvas
            ref={canvasRef}
            className="rounded shadow-sm border border-[var(--border-plate)] bg-white"
          />
        </div>
      </div>
    </div>
  );
};

/* ---------------- VISUAL PAGE ORGANIZER / STUDIO ---------------- */
export type OrganizerPreset =
  | 'organizer'
  | 'studio'
  | 'extract'
  | 'delete'
  | 'reorder'
  | 'rotate'
  | 'duplicate'
  | 'reverse';

interface PageSlot {
  uid: string;
  sourceIndex: number; // which uploaded source PDF
  sourceName: string;
  pageIndex: number; // 0-based
  rotation: number; // 0, 90, 180, 270
  thumbUrl: string;
  selected: boolean;
}

export const PdfOrganizerSuite: React.FC<{
  preset: OrganizerPreset;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ preset, initialPayload, onRecordFile }) => {
  const [sources, setSources] = useState<Uint8Array[]>([]);
  const [slots, setSlots] = useState<PageSlot[]>([]);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const addInputRef = useRef<HTMLInputElement>(null);

  const appendPdfFiles = async (incoming: File[]) => {
    const pdfs = incoming.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfs.length === 0) return;
    setLoading(true);
    setStatus(null);
    try {
      const nextSources = [...sources];
      const addedSlots: PageSlot[] = [];
      for (const f of pdfs) {
        onRecordFile(f);
        const buf = new Uint8Array(await f.arrayBuffer());
        const srcIdx = nextSources.length;
        nextSources.push(buf);
        const thumbs = await renderAllThumbnails(buf, 200);
        for (const t of thumbs) {
          addedSlots.push({
            uid: `${srcIdx}-${t.pageNumber}-${Math.random().toString(36).slice(2, 7)}`,
            sourceIndex: srcIdx,
            sourceName: f.name,
            pageIndex: t.pageNumber - 1,
            rotation: 0,
            thumbUrl: t.dataUrl,
            selected: false,
          });
        }
      }
      setSources(nextSources);
      setSlots((prev) => {
        const combined = [...prev, ...addedSlots];
        if (preset === 'reverse' && prev.length === 0) {
          return [...combined].reverse();
        }
        return combined;
      });
    } catch {
      setStatus('Failed to load one of the PDF files.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) {
      void appendPdfFiles(initialPayload.files);
    } else if (initialPayload?.file) {
      void appendPdfFiles([initialPayload.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const moveSlot = (index: number, delta: -1 | 1) => {
    const next = index + delta;
    if (next < 0 || next >= slots.length) return;
    const copy = [...slots];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setSlots(copy);
  };

  const rotateSlot = (uid: string, deg = 90) => {
    setSlots((prev) =>
      prev.map((s) => (s.uid === uid ? { ...s, rotation: (s.rotation + deg) % 360 } : s))
    );
  };

  const duplicateSlot = (index: number) => {
    const target = slots[index];
    const clone: PageSlot = {
      ...target,
      uid: `${target.uid}-copy-${Math.random().toString(36).slice(2, 6)}`,
      selected: false,
    };
    const copy = [...slots];
    copy.splice(index + 1, 0, clone);
    setSlots(copy);
  };

  const deleteSlot = (uid: string) => {
    setSlots((prev) => prev.filter((s) => s.uid !== uid));
  };

  const toggleSelect = (uid: string) => {
    setSlots((prev) =>
      prev.map((s) => (s.uid === uid ? { ...s, selected: !s.selected } : s))
    );
  };

  const exportSlots = async (targetSlots: PageSlot[], filename: string) => {
    if (targetSlots.length === 0) {
      setStatus('Select or keep at least 1 page to export.');
      return;
    }
    setLoading(true);
    setStatus(null);
    try {
      const loadedCache = new Map<number, PDFDocument>();
      for (const s of targetSlots) {
        if (!loadedCache.has(s.sourceIndex)) {
          loadedCache.set(s.sourceIndex, await PDFDocument.load(sources[s.sourceIndex]));
        }
      }
      const out = await PDFDocument.create();
      for (const s of targetSlots) {
        const srcDoc = loadedCache.get(s.sourceIndex)!;
        const [copied] = await out.copyPages(srcDoc, [s.pageIndex]);
        if (s.rotation !== 0) {
          const current = copied.getRotation().angle;
          copied.setRotation(degrees((current + s.rotation) % 360));
        }
        out.addPage(copied);
      }
      const bytes = await out.save({ useObjectStreams: true });
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), filename);
      setStatus(`Exported ${targetSlots.length} page(s) to ${filename}.`);
    } catch {
      setStatus('Error building output PDF.');
    } finally {
      setLoading(false);
    }
  };

  const selectedSlots = slots.filter((s) => s.selected);

  if (slots.length === 0 && !loading) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        multiple={preset === 'studio' || preset === 'organizer'}
        label={
          preset === 'studio'
            ? 'Drop one or more PDFs into PDF Studio'
            : 'Drop a PDF to organize, rotate, extract, or delete pages'
        }
        hint="Visual thumbnail workspace · All processing happens locally in browser RAM"
        onFiles={(fs) => void appendPdfFiles(fs)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Studio Control Strip */}
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={addInputRef}
            type="file"
            accept="application/pdf,.pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              const fs = Array.from(e.target.files ?? []);
              if (fs.length > 0) void appendPdfFiles(fs);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => addInputRef.current?.click()}
            className="glass-pill inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium"
          >
            <Plus className="h-3.5 w-3.5" />
            Add PDF
          </button>
          <button
            type="button"
            onClick={() => setSlots((prev) => [...prev].reverse())}
            className="glass-pill inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Reverse
          </button>
          <button
            type="button"
            onClick={() =>
              setSlots((prev) => prev.map((s) => ({ ...s, rotation: (s.rotation + 90) % 360 })))
            }
            className="glass-pill inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium"
          >
            <RotateCw className="h-3.5 w-3.5" />
            Rotate All
          </button>
          {selectedSlots.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => void exportSlots(selectedSlots, 'extracted-pages.pdf')}
                className="glass-pill rounded px-3 py-1.5 text-xs font-semibold text-[var(--accent)]"
              >
                Extract Selected ({selectedSlots.length})
              </button>
              <button
                type="button"
                onClick={() => setSlots((prev) => prev.filter((s) => !s.selected))}
                className="glass-pill rounded px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400"
              >
                Delete Selected
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {slots.length} PAGES
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => void exportSlots(slots, 'jellykit-organized.pdf')}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {loading ? 'Working...' : 'Export PDF'}
          </button>
        </div>
      </div>

      {status && (
        <div className="font-mono text-xs text-[var(--led-green)] font-medium">{status}</div>
      )}

      {/* Visual Page Thumbnail Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
        {slots.map((slot, idx) => (
          <div
            key={slot.uid}
            className={`glass-panel rounded-md p-2.5 flex flex-col justify-between gap-2 transition ${
              slot.selected ? 'border-[var(--accent)] ring-1 ring-[var(--accent)]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={() => toggleSelect(slot.uid)}
                className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-[var(--text-secondary)]"
              >
                {slot.selected ? (
                  <CheckSquare className="h-3.5 w-3.5 text-[var(--accent)]" />
                ) : (
                  <Square className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                )}
                <span>{String(idx + 1).padStart(2, '0')}</span>
              </button>
              {slot.rotation !== 0 && (
                <span className="font-mono text-[10px] text-[var(--accent)]">
                  {slot.rotation}°
                </span>
              )}
            </div>

            <div
              onClick={() => toggleSelect(slot.uid)}
              className="glass-recessed rounded p-1.5 flex items-center justify-center aspect-[3/4] overflow-hidden cursor-pointer"
            >
              <img
                src={slot.thumbUrl}
                alt={`Page ${idx + 1}`}
                style={{ transform: `rotate(${slot.rotation}deg)` }}
                className="max-h-full max-w-full object-contain transition-transform duration-150"
              />
            </div>

            <div className="flex items-center justify-between gap-1 pt-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveSlot(idx, -1)}
                title="Move left"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <ArrowLeft className="h-3 w-3" />
              </button>
              <button
                type="button"
                disabled={idx === slots.length - 1}
                onClick={() => moveSlot(idx, 1)}
                title="Move right"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30"
              >
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => rotateSlot(slot.uid)}
                title="Rotate 90°"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
              >
                <RotateCw className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => duplicateSlot(idx)}
                title="Duplicate page"
                className="p-1 rounded hover:bg-black/5 dark:hover:bg-white/10"
              >
                <CopyPlus className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => deleteSlot(slot.uid)}
                title="Delete page"
                className="p-1 rounded text-rose-500 hover:bg-rose-500/10"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- PDF METADATA EDITOR / STRIPPER ---------------- */
export const PdfMetadataTool: React.FC<{
  stripDefault?: boolean;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ stripDefault = false, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [meta, setMeta] = useState({
    title: '',
    author: '',
    subject: '',
    keywords: '',
    creator: '',
    producer: '',
  });
  const [status, setStatus] = useState<string | null>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
    setFile(f);
    setBytes(buf);
    setMeta({
      title: doc.getTitle() ?? '',
      author: doc.getAuthor() ?? '',
      subject: doc.getSubject() ?? '',
      keywords: doc.getKeywords() ?? '',
      creator: doc.getCreator() ?? '',
      producer: doc.getProducer() ?? '',
    });
    setStatus(stripDefault ? 'Ready to strip all metadata.' : null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const savePdf = async (stripAll: boolean) => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    if (stripAll) {
      doc.setTitle('');
      doc.setAuthor('');
      doc.setSubject('');
      doc.setKeywords([]);
      doc.setCreator('');
      doc.setProducer('');
      setMeta({ title: '', author: '', subject: '', keywords: '', creator: '', producer: '' });
    } else {
      doc.setTitle(meta.title);
      doc.setAuthor(meta.author);
      doc.setSubject(meta.subject);
      doc.setKeywords(
        meta.keywords
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean)
      );
      doc.setCreator(meta.creator);
      doc.setProducer(meta.producer);
    }
    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `${stripAll ? 'clean' : 'meta'}-${file.name}`
    );
    setStatus(stripAll ? 'All metadata stripped and downloaded.' : 'Updated metadata saved.');
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to inspect, edit, or remove metadata"
        hint="Reads & writes Title, Author, Subject, Keywords, Creator, and Producer locally"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(
          [
            { key: 'title', label: 'Title' },
            { key: 'author', label: 'Author' },
            { key: 'subject', label: 'Subject' },
            { key: 'keywords', label: 'Keywords (comma-separated)' },
            { key: 'creator', label: 'Creator App' },
            { key: 'producer', label: 'PDF Producer' },
          ] as const
        ).map((field) => (
          <label key={field.key} className="glass-recessed rounded-md p-3 space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {field.label}
            </span>
            <input
              type="text"
              value={meta[field.key]}
              onChange={(e) => setMeta((p) => ({ ...p, [field.key]: e.target.value }))}
              className="w-full bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void savePdf(false)}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Save Metadata & Export
        </button>
        <button
          type="button"
          onClick={() => void savePdf(true)}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium text-[var(--accent)]"
        >
          <Eraser className="h-3.5 w-3.5" />
          Strip All Metadata
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          Choose another PDF
        </button>
      </div>

      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- PDF SIZE ANALYZER ---------------- */
export const PdfSizeAnalyzerTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [info, setInfo] = useState<PdfInspection | null>(null);

  const analyze = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const result = await inspectPdfDetails(buf);
    setInfo(result);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void analyze(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!file || !info) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to inspect structure, page geometry, and embedded images"
        hint="Analyzes byte size, per-page dimensions, and image draw counts locally"
        onFiles={(fs) => void analyze(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'File Size', value: formatBytes(file.size) },
          { label: 'Total Pages', value: String(info.pageCount) },
          { label: 'Avg / Page', value: formatBytes(Math.round(file.size / Math.max(1, info.pageCount))) },
          { label: 'Image Objects', value: String(info.totalImageOps) },
        ].map((stat) => (
          <div key={stat.label} className="glass-recessed rounded-md p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {stat.label}
            </div>
            <div className="mt-1 font-mono text-base font-bold text-[var(--text-primary)]">
              {stat.value}
            </div>
          </div>
        ))}
      </div>

      <div className="glass-recessed rounded-md overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--border-plate)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <th className="px-4 py-2.5">Page</th>
              <th className="px-4 py-2.5">Dimensions (pt)</th>
              <th className="px-4 py-2.5">Size (mm)</th>
              <th className="px-4 py-2.5">Orientation</th>
              <th className="px-4 py-2.5">Image Draws</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)] font-mono text-[11px]">
            {info.pages.map((p) => (
              <tr key={p.pageNumber}>
                <td className="px-4 py-2 font-semibold">{String(p.pageNumber).padStart(2, '0')}</td>
                <td className="px-4 py-2">
                  {p.widthPt} × {p.heightPt}
                </td>
                <td className="px-4 py-2">
                  {Math.round(p.widthPt * 0.352778)} × {Math.round(p.heightPt * 0.352778)}
                </td>
                <td className="px-4 py-2">{p.orientation}</td>
                <td className="px-4 py-2">{p.imageOps}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={() => {
          setFile(null);
          setInfo(null);
        }}
        className="glass-pill rounded-md px-3.5 py-2 text-xs text-[var(--text-secondary)]"
      >
        Analyze another PDF
      </button>
    </div>
  );
};


/* ---------------- PDF PRESENTATION MODE ---------------- */
export const PdfPresentationTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [slide, setSlide] = useState(1);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const doc = await loadPdfJsDoc(buf);
    setFile(f);
    setBytes(buf);
    setNumPages(doc.numPages);
    setSlide(1);
    await doc.cleanup();
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!bytes || !canvasRef.current) return;
    let cancelled = false;
    void (async () => {
      const doc = await loadPdfJsDoc(bytes);
      const rendered = await renderPageToCanvas(doc, slide, 1.8);
      await doc.cleanup();
      if (cancelled || !canvasRef.current) return;
      const c = canvasRef.current;
      c.width = rendered.width;
      c.height = rendered.height;
      c.getContext('2d')?.drawImage(rendered, 0, 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [bytes, slide]);

  useEffect(() => {
    if (!bytes) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        setSlide((s) => Math.min(numPages, s + 1));
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSlide((s) => Math.max(1, s - 1));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [bytes, numPages]);

  if (!file || !bytes) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF deck to present full-screen with keyboard controls"
        hint="Navigate slides with ← / → / Spacebar"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div ref={stageRef} className="space-y-3 bg-[#10100f] rounded-lg p-4 text-[#f2f0ea]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={slide <= 1}
            onClick={() => setSlide((s) => Math.max(1, s - 1))}
            className="rounded border border-white/15 px-2.5 py-1 text-xs disabled:opacity-40"
          >
            ← Prev
          </button>
          <span className="font-mono text-xs">
            SLIDE {String(slide).padStart(2, '0')} / {String(numPages).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={slide >= numPages}
            onClick={() => setSlide((s) => Math.min(numPages, s + 1))}
            className="rounded border border-white/15 px-2.5 py-1 text-xs disabled:opacity-40"
          >
            Next →
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void stageRef.current?.requestFullscreen?.()}
            className="hw-primary rounded px-3 py-1 text-xs font-semibold"
          >
            Fullscreen
          </button>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setBytes(null);
            }}
            className="rounded border border-white/15 px-2.5 py-1 text-xs"
          >
            Exit
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center min-h-[420px]">
        <canvas ref={canvasRef} className="max-h-[75vh] max-w-full rounded bg-white shadow-xl" />
      </div>
    </div>
  );
};
