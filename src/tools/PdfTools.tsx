import React, { useState, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import JSZip from 'jszip';
import { ArrowUp, ArrowDown, Trash2, Download, FileText } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { buildPdfFromCanvases, loadPdfJsDoc, renderPageToCanvas } from './pdfEngine';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

interface PdfToolProps {
  mode: 'merge' | 'split' | 'compress' | 'remove-range' | 'odd-even';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}

function parsePageRanges(input: string, maxPages: number): number[] {
  const indices = new Set<number>();
  for (const part of input.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    if (trimmed.includes('-')) {
      const [aStr, bStr] = trimmed.split('-');
      const a = Math.max(1, parseInt(aStr, 10));
      const b = Math.min(maxPages, parseInt(bStr, 10));
      if (!Number.isNaN(a) && !Number.isNaN(b) && a <= b) {
        for (let i = a; i <= b; i++) indices.add(i - 1);
      }
    } else {
      const n = parseInt(trimmed, 10);
      if (!Number.isNaN(n) && n >= 1 && n <= maxPages) indices.add(n - 1);
    }
  }
  return Array.from(indices);
}

export const PdfTools: React.FC<PdfToolProps> = ({
  mode,
  initialPayload,
  onRecordFile,
}) => {
  const [files, setFiles] = useState<{ file: File; pages: number }[]>([]);
  const [pageCount, setPageCount] = useState<number>(0);
  const [rangeText, setRangeText] = useState('1-2');
  const [compressMode, setCompressMode] = useState<'lossless' | 'balanced' | 'compact'>('lossless');
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const addFiles = async (incoming: File[]) => {
    const pdfs = incoming.filter(
      (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
    );
    if (pdfs.length === 0) {
      setStatus('Please select valid .pdf files.');
      return;
    }
    pdfs.forEach(onRecordFile);
    setStatus(null);

    if (mode === 'merge') {
      const loaded: { file: File; pages: number }[] = [];
      for (const f of pdfs) {
        try {
          const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
          loaded.push({ file: f, pages: doc.getPageCount() });
        } catch {
          loaded.push({ file: f, pages: 0 });
        }
      }
      setFiles((prev) => [...prev, ...loaded]);
    } else {
      const target = pdfs[0];
      try {
        const bytes = await target.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const count = doc.getPageCount();
        setFiles([{ file: target, pages: count }]);
        setPageCount(count);
        setRangeText(count > 1 ? `1-${Math.min(2, count)}` : '1');
      } catch {
        setStatus('Could not read PDF (it may be encrypted).');
      }
    }
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) {
      void addFiles(initialPayload.files);
    } else if (initialPayload?.file) {
      void addFiles([initialPayload.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const moveFile = (index: number, dir: -1 | 1) => {
    const next = index + dir;
    if (next < 0 || next >= files.length) return;
    const copy = [...files];
    [copy[index], copy[next]] = [copy[next], copy[index]];
    setFiles(copy);
  };

  const handleMerge = async () => {
    if (files.length < 2) {
      setStatus('Add at least 2 PDF files to merge.');
      return;
    }
    setBusy(true);
    setStatus(null);
    try {
      const merged = await PDFDocument.create();
      for (const item of files) {
        const bytes = await item.file.arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        const copied = await merged.copyPages(doc, doc.getPageIndices());
        copied.forEach((p) => merged.addPage(p));
      }
      const out = await merged.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        'merged-jellykit.pdf'
      );
      setStatus(`Merged ${files.length} PDFs (${merged.getPageCount()} pages total).`);
    } catch {
      setStatus('Error merging PDFs — ensure none are password-protected.');
    } finally {
      setBusy(false);
    }
  };

  const handleSplitRange = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    try {
      const bytes = await files[0].file.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const indices = parsePageRanges(rangeText, src.getPageCount());
      if (indices.length === 0) {
        setStatus(`Enter valid pages between 1 and ${src.getPageCount()}.`);
        setBusy(false);
        return;
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, indices);
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `extracted-${files[0].file.name}`
      );
      setStatus(`Extracted ${indices.length} page(s) into a new PDF.`);
    } catch {
      setStatus('Failed to split PDF.');
    } finally {
      setBusy(false);
    }
  };

  const handleSplitAllZip = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    try {
      const bytes = await files[0].file.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const zip = new JSZip();
      for (let i = 0; i < src.getPageCount(); i++) {
        const single = await PDFDocument.create();
        const [page] = await single.copyPages(src, [i]);
        single.addPage(page);
        const out = await single.save({ useObjectStreams: true });
        zip.file(`page-${String(i + 1).padStart(3, '0')}.pdf`, out);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(zipBlob, `${files[0].file.name.replace(/\.pdf$/i, '')}-pages.zip`);
      setStatus(`Split ${src.getPageCount()} pages into a ZIP archive.`);
    } catch {
      setStatus('Failed to split all pages.');
    } finally {
      setBusy(false);
    }
  };

  const handleCompress = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    try {
      const srcFile = files[0].file;
      const bytes = await srcFile.arrayBuffer();
      let out: Uint8Array;

      if (compressMode === 'lossless') {
        const src = await PDFDocument.load(bytes);
        const clean = await PDFDocument.create();
        const copied = await clean.copyPages(src, src.getPageIndices());
        copied.forEach((p) => clean.addPage(p));
        clean.setTitle('');
        clean.setAuthor('');
        clean.setSubject('');
        clean.setKeywords([]);
        clean.setProducer('');
        clean.setCreator('');
        out = await clean.save({ useObjectStreams: true });
      } else {
        const scale = compressMode === 'balanced' ? 1.4 : 1.05;
        const quality = compressMode === 'balanced' ? 0.72 : 0.5;
        const jsDoc = await loadPdfJsDoc(new Uint8Array(bytes));
        const canvases: HTMLCanvasElement[] = [];
        for (let i = 1; i <= jsDoc.numPages; i++) {
          canvases.push(await renderPageToCanvas(jsDoc, i, scale));
        }
        await jsDoc.cleanup();
        out = await buildPdfFromCanvases(canvases, quality);
      }

      const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
      downloadBlob(blob, `compressed-${srcFile.name}`);
      const delta = srcFile.size - blob.size;
      const pct = Math.round((delta / Math.max(1, srcFile.size)) * 100);
      setStatus(
        delta > 0
          ? `Compressed ${formatBytes(srcFile.size)} → ${formatBytes(blob.size)} (${pct}% smaller).`
          : `Rebuilt clean PDF (${formatBytes(blob.size)}) with metadata stripped.`
      );
    } catch {
      setStatus('Failed to compress PDF.');
    } finally {
      setBusy(false);
    }
  };

  const handleRemoveRange = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    try {
      const bytes = await files[0].file.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const toRemove = new Set(parsePageRanges(rangeText, total));
      const keep = src.getPageIndices().filter((i) => !toRemove.has(i));
      if (keep.length === 0) {
        setStatus('Cannot remove every page — leave at least 1 page.');
        setBusy(false);
        return;
      }
      const outDoc = await PDFDocument.create();
      const copied = await outDoc.copyPages(src, keep);
      copied.forEach((p) => outDoc.addPage(p));
      const out = await outDoc.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `trimmed-${files[0].file.name}`
      );
      setStatus(`Removed ${toRemove.size} page(s); saved ${keep.length} remaining pages.`);
    } catch {
      setStatus('Failed to remove pages.');
    } finally {
      setBusy(false);
    }
  };

  const handleOddEven = async (parity: 'odd' | 'even' | 'both-zip') => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    try {
      const bytes = await files[0].file.arrayBuffer();
      const src = await PDFDocument.load(bytes);
      const total = src.getPageCount();
      const oddIdx = src.getPageIndices().filter((i) => (i + 1) % 2 === 1);
      const evenIdx = src.getPageIndices().filter((i) => (i + 1) % 2 === 0);

      const buildSubset = async (indices: number[]) => {
        const doc = await PDFDocument.create();
        if (indices.length > 0) {
          const copied = await doc.copyPages(src, indices);
          copied.forEach((p) => doc.addPage(p));
        }
        return doc.save({ useObjectStreams: true });
      };

      if (parity === 'both-zip') {
        const zip = new JSZip();
        zip.file('odd-pages.pdf', await buildSubset(oddIdx));
        zip.file('even-pages.pdf', await buildSubset(evenIdx));
        const blob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(blob, `${files[0].file.name.replace(/\.pdf$/i, '')}-odd-even.zip`);
        setStatus(`Exported ${oddIdx.length} odd and ${evenIdx.length} even pages in ZIP.`);
      } else {
        const chosen = parity === 'odd' ? oddIdx : evenIdx;
        if (chosen.length === 0) {
          setStatus(`No ${parity} pages found in this ${total}-page PDF.`);
          setBusy(false);
          return;
        }
        const out = await buildSubset(chosen);
        downloadBlob(
          new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
          `${parity}-${files[0].file.name}`
        );
        setStatus(`Extracted ${chosen.length} ${parity} page(s).`);
      }
    } catch {
      setStatus('Failed to split odd/even pages.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDrop
        accept="application/pdf,.pdf"
        multiple={mode === 'merge'}
        label={
          mode === 'merge'
            ? 'Drop PDF files to combine'
            : mode === 'split'
              ? 'Drop a PDF file to split or extract pages'
              : mode === 'remove-range'
                ? 'Drop a PDF to remove specific page ranges (e.g. 2-4, 9)'
                : mode === 'odd-even'
                  ? 'Drop a PDF to extract odd or even pages'
                  : 'Drop a PDF file to compress & optimize'
        }
        hint="Processed 100% locally via pdf-lib & PDF.js · Nothing leaves your device"
        onFiles={(incoming) => void addFiles(incoming)}
      />

      {files.length > 0 && (
        <div className="glass-recessed rounded-lg p-5 space-y-4">
          <div className="space-y-2">
            {files.map((item, idx) => (
              <div
                key={`${item.file.name}-${idx}`}
                className="flex items-center justify-between gap-3 rounded-md bg-[var(--surface-plate)] border border-[var(--border-plate)] px-4 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <FileText className="h-4 w-4 text-[var(--accent)] shrink-0" />
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {item.file.name}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {formatBytes(item.file.size)}
                      {item.pages > 0 ? ` · ${item.pages} pages` : ''}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {mode === 'merge' && (
                    <>
                      <button
                        type="button"
                        onClick={() => moveFile(idx, -1)}
                        className="p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                        aria-label="Move up"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => moveFile(idx, 1)}
                        className="p-1.5 rounded hover:bg-black/5 dark:hover:bg-white/10"
                        aria-label="Move down"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 rounded text-rose-500 hover:bg-rose-500/10"
                    aria-label="Remove"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {mode === 'merge' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleMerge()}
              className="hw-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              {busy ? 'Merging...' : `Merge ${files.length} PDFs`}
            </button>
          )}

          {mode === 'split' && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 flex-1 min-w-[200px]">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Page range (e.g. 1-3, 5) — Total {pageCount} pages
                </span>
                <input
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  className="glass-pill w-full rounded-md px-3.5 py-2 text-xs font-semibold bg-transparent focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSplitRange()}
                className="hw-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Extract Range
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSplitAllZip()}
                className="glass-pill rounded-md px-4 py-2.5 text-xs font-semibold text-[var(--text-primary)]"
              >
                Split All Pages (.zip)
              </button>
            </div>
          )}

          {mode === 'remove-range' && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="space-y-1 flex-1 min-w-[200px]">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  Pages to remove (e.g. 2-4, 9) — Total {pageCount} pages
                </span>
                <input
                  type="text"
                  value={rangeText}
                  onChange={(e) => setRangeText(e.target.value)}
                  className="glass-pill w-full rounded-md px-3.5 py-2 text-xs font-semibold bg-transparent focus:outline-none"
                />
              </label>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleRemoveRange()}
                className="hw-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Remove Range &amp; Export
              </button>
            </div>
          )}

          {mode === 'odd-even' && (
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOddEven('odd')}
                className="hw-primary inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Extract Odd Pages
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOddEven('even')}
                className="glass-pill inline-flex items-center gap-2 rounded-md px-4 py-2.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Extract Even Pages
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleOddEven('both-zip')}
                className="glass-pill rounded-md px-4 py-2.5 text-xs font-semibold"
              >
                Both (.zip)
              </button>
            </div>
          )}

          {mode === 'compress' && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'lossless', label: 'Lossless (Keep Vector Text)' },
                    { id: 'balanced', label: 'Balanced (100 DPI Raster)' },
                    { id: 'compact', label: 'Max Compression (75 DPI)' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setCompressMode(opt.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                      compressMode === opt.id
                        ? 'hw-primary'
                        : 'glass-pill text-[var(--text-secondary)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleCompress()}
                className="hw-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {busy ? 'Compressing...' : 'Compress & Download PDF'}
              </button>
            </div>
          )}

          {status && (
            <p className="font-mono text-xs font-medium text-[var(--led-green)]">{status}</p>
          )}
        </div>
      )}
    </div>
  );
};
