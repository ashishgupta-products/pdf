import React, { useState, useEffect, useRef } from 'react';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Undo2,
  Type,
  Highlighter,
  Underline,
  PenTool,
  Square,
  Eraser,
  Camera,
} from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import {
  buildPdfFromCanvases,
  loadPdfJsDoc,
  renderPageToCanvas,
} from './pdfEngine';
import type { DroppedPayload } from '../types/jellykit';

function hexToRgbNorm(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

/* ---------------- INTERACTIVE PDF EDITOR / SIGN / REDACT ---------------- */
type EditorMode = 'text' | 'highlight' | 'underline' | 'sign' | 'redact';

interface OverlayItem {
  id: string;
  page: number; // 1-based
  kind: EditorMode;
  // Normalized 0..1 coordinates relative to page width & height (top-left origin)
  x: number;
  y: number;
  w: number;
  h: number;
  text?: string;
  fontSize?: number;
  color?: string;
  sigDataUrl?: string;
}

export const PdfInteractiveEditorTool: React.FC<{
  initialMode: EditorMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialMode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [mode, setMode] = useState<EditorMode>(initialMode);
  const [overlays, setOverlays] = useState<OverlayItem[]>([]);

  // Text & signature settings
  const [textValue, setTextValue] = useState('Approved');
  const [fontSize, setFontSize] = useState(16);
  const [textColor, setTextColor] = useState('#181817');
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [typedSig, setTypedSig] = useState('');

  // Drag rectangle state (for highlight & redact)
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurr, setDragCurr] = useState<{ x: number; y: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const pageCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigPadRef = useRef<HTMLCanvasElement>(null);
  const drawingSigRef = useRef(false);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const doc = await loadPdfJsDoc(buf);
    setFile(f);
    setBytes(buf);
    setNumPages(doc.numPages);
    setPageNum(1);
    setOverlays([]);
    setStatus(null);
    await doc.cleanup();
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!bytes || !pageCanvasRef.current) return;
    let cancelled = false;
    void (async () => {
      const doc = await loadPdfJsDoc(bytes);
      const rendered = await renderPageToCanvas(doc, pageNum, 1.35);
      await doc.cleanup();
      if (cancelled || !pageCanvasRef.current) return;
      const c = pageCanvasRef.current;
      c.width = rendered.width;
      c.height = rendered.height;
      c.getContext('2d')?.drawImage(rendered, 0, 0);
    })();
    return () => {
      cancelled = true;
    };
  }, [bytes, pageNum]);

  const getRelativePoint = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const pt = getRelativePoint(e);
    if (mode === 'text') {
      if (!textValue.trim()) return;
      setOverlays((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          page: pageNum,
          kind: 'text',
          x: pt.x,
          y: pt.y,
          w: 0.2,
          h: 0.04,
          text: textValue,
          fontSize,
          color: textColor,
        },
      ]);
      return;
    }

    if (mode === 'sign') {
      if (!sigDataUrl) {
        setStatus('Draw or type a signature first, then click on the page to place it.');
        return;
      }
      setStatus(null);
      setOverlays((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          page: pageNum,
          kind: 'sign',
          x: Math.max(0, pt.x - 0.12),
          y: Math.max(0, pt.y - 0.04),
          w: 0.24,
          h: 0.08,
          sigDataUrl,
        },
      ]);
      return;
    }

    setDragStart(pt);
    setDragCurr(pt);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!dragStart) return;
    setDragCurr(getRelativePoint(e));
  };

  const handleMouseUp = () => {
    if (!dragStart || !dragCurr) return;
    const x = Math.min(dragStart.x, dragCurr.x);
    const y = Math.min(dragStart.y, dragCurr.y);
    const w = Math.abs(dragCurr.x - dragStart.x);
    const h = Math.abs(dragCurr.y - dragStart.y);
    setDragStart(null);
    setDragCurr(null);
    if (w < 0.015 || h < 0.01) return;

    setOverlays((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        page: pageNum,
        kind: mode,
        x,
        y,
        w,
        h,
      },
    ]);
  };

  // Signature pad helpers
  const startSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = sigPadRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    drawingSigRef.current = true;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#181817';
    ctx.beginPath();
    ctx.moveTo(
      ((e.clientX - rect.left) / rect.width) * c.width,
      ((e.clientY - rect.top) / rect.height) * c.height
    );
  };

  const moveSigDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingSigRef.current || !sigPadRef.current) return;
    const c = sigPadRef.current;
    const rect = c.getBoundingClientRect();
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.lineTo(
      ((e.clientX - rect.left) / rect.width) * c.width,
      ((e.clientY - rect.top) / rect.height) * c.height
    );
    ctx.stroke();
  };

  const endSigDraw = () => {
    if (!drawingSigRef.current || !sigPadRef.current) return;
    drawingSigRef.current = false;
    setSigDataUrl(sigPadRef.current.toDataURL('image/png'));
  };

  const applyTypedSignature = (val: string) => {
    setTypedSig(val);
    const c = document.createElement('canvas');
    c.width = 420;
    c.height = 120;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!val.trim()) {
      setSigDataUrl(null);
      return;
    }
    ctx.fillStyle = '#181817';
    ctx.font = 'italic 48px Georgia, serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(val, 16, 64);
    setSigDataUrl(c.toDataURL('image/png'));
  };

  const handleExport = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setStatus(null);
    try {
      const hasRedactions = overlays.some((o) => o.kind === 'redact');
      const doc = await PDFDocument.load(bytes);
      const font = await doc.embedFont(StandardFonts.HelveticaBold);

      for (const item of overlays) {
        const page = doc.getPage(item.page - 1);
        const { width, height } = page.getSize();
        const px = item.x * width;
        const pyTop = item.y * height;

        if (item.kind === 'text' && item.text) {
          const sz = item.fontSize ?? 16;
          page.drawText(item.text, {
            x: px,
            y: height - pyTop - sz * 0.85,
            size: sz,
            font,
            color: hexToRgbNorm(item.color ?? '#181817'),
          });
        } else if (item.kind === 'highlight') {
          page.drawRectangle({
            x: px,
            y: height - pyTop - item.h * height,
            width: item.w * width,
            height: item.h * height,
            color: rgb(1, 0.88, 0.25),
            opacity: 0.42,
          });
        } else if (item.kind === 'underline') {
          page.drawRectangle({
            x: px,
            y: height - pyTop - item.h * height,
            width: item.w * width,
            height: 2,
            color: rgb(0.92, 0.32, 0.1),
          });
        } else if (item.kind === 'redact') {
          page.drawRectangle({
            x: px,
            y: height - pyTop - item.h * height,
            width: item.w * width,
            height: item.h * height,
            color: rgb(0.05, 0.05, 0.05),
            opacity: 1,
          });
        } else if (item.kind === 'sign' && item.sigDataUrl) {
          const pngBytes = await fetch(item.sigDataUrl).then((r) => r.arrayBuffer());
          const img = await doc.embedPng(pngBytes);
          page.drawImage(img, {
            x: px,
            y: height - pyTop - item.h * height,
            width: item.w * width,
            height: item.h * height,
          });
        }
      }

      let finalBytes = await doc.save({ useObjectStreams: true });

      // Secure Redaction: rasterize pages so underlying text cannot be copied out
      if (hasRedactions) {
        const jsDoc = await loadPdfJsDoc(new Uint8Array(finalBytes));
        const canvases: HTMLCanvasElement[] = [];
        for (let i = 1; i <= jsDoc.numPages; i++) {
          canvases.push(await renderPageToCanvas(jsDoc, i, 2));
        }
        await jsDoc.cleanup();
        finalBytes = await buildPdfFromCanvases(canvases, 0.9);
      }

      downloadBlob(
        new Blob([new Uint8Array(finalBytes)], { type: 'application/pdf' }),
        `${hasRedactions ? 'redacted' : 'edited'}-${file.name}`
      );
      setStatus(
        hasRedactions
          ? 'Exported flattened redacted PDF (text layer permanently stripped).'
          : 'Exported edited PDF.'
      );
    } catch {
      setStatus('Failed to export PDF.');
    } finally {
      setBusy(false);
    }
  };

  if (!file || !bytes) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          initialMode === 'sign'
            ? 'Drop a PDF to sign locally'
            : initialMode === 'redact'
              ? 'Drop a PDF to permanently redact sensitive areas'
              : 'Drop a PDF to annotate, sign, highlight, or redact'
        }
        hint="Click or drag on any page · Redactions automatically flatten text layers"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  const pageOverlays = overlays.filter((o) => o.page === pageNum);

  return (
    <div className="space-y-4">
      {/* Mode & Action Bar */}
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'text', label: 'Text', icon: Type },
              { id: 'highlight', label: 'Highlight', icon: Highlighter },
              { id: 'underline', label: 'Underline', icon: Underline },
              { id: 'sign', label: 'Sign', icon: PenTool },
              { id: 'redact', label: 'Redact', icon: Square },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium transition ${
                mode === m.id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              <m.icon className="h-3.5 w-3.5" />
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => p - 1)}
            className="glass-pill rounded p-1.5 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs tabular-nums">
            {String(pageNum).padStart(2, '0')} / {String(numPages).padStart(2, '0')}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => p + 1)}
            className="glass-pill rounded p-1.5 disabled:opacity-40"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={overlays.length === 0}
            onClick={() => setOverlays((p) => p.slice(0, -1))}
            className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleExport()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            {busy ? 'Exporting...' : 'Export PDF'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Tool Settings Panel */}
        <div className="lg:col-span-4 space-y-3">
          {mode === 'text' && (
            <div className="glass-recessed rounded-md p-4 space-y-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Click anywhere on the page to stamp text
              </div>
              <input
                type="text"
                value={textValue}
                onChange={(e) => setTextValue(e.target.value)}
                placeholder="Text to insert"
                className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent focus:outline-none"
              />
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={8}
                  max={64}
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className="glass-pill w-20 rounded px-2.5 py-1.5 text-xs bg-transparent"
                />
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                />
              </div>
            </div>
          )}

          {mode === 'sign' && (
            <div className="glass-recessed rounded-md p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  Draw or type signature, then click page
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const c = sigPadRef.current;
                    c?.getContext('2d')?.clearRect(0, 0, c.width, c.height);
                    setSigDataUrl(null);
                    setTypedSig('');
                  }}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)]"
                >
                  <Eraser className="h-3 w-3" />
                  Clear
                </button>
              </div>
              <canvas
                ref={sigPadRef}
                width={320}
                height={110}
                onPointerDown={startSigDraw}
                onPointerMove={moveSigDraw}
                onPointerUp={endSigDraw}
                onPointerLeave={endSigDraw}
                className="w-full rounded border border-[var(--border-plate)] bg-white touch-none cursor-crosshair"
              />
              <input
                type="text"
                value={typedSig}
                onChange={(e) => applyTypedSignature(e.target.value)}
                placeholder="Or type signature here..."
                className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent focus:outline-none"
              />
            </div>
          )}

          {(mode === 'highlight' || mode === 'underline' || mode === 'redact') && (
            <div className="glass-recessed rounded-md p-4 space-y-2">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                {mode === 'redact'
                  ? 'Secure Redaction'
                  : mode === 'underline'
                    ? 'Underline Annotation'
                    : 'Highlight Area'}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                {mode === 'redact'
                  ? 'Click and drag across sensitive content. On export, pages are rasterized so underlying text is permanently removed.'
                  : mode === 'underline'
                    ? 'Click and drag across text to draw a crisp underline stroke.'
                    : 'Click and drag across text on the page to place a highlight band.'}
              </p>
            </div>
          )}

          {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
        </div>

        {/* Interactive Page Canvas */}
        <div className="lg:col-span-8 glass-recessed rounded-md p-4 flex justify-center overflow-auto max-h-[600px]">
          <div
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            className="relative inline-block select-none cursor-crosshair shadow-sm border border-[var(--border-plate)] bg-white"
          >
            <canvas ref={pageCanvasRef} className="block max-w-full h-auto" />

            {/* Live placed overlays */}
            {pageOverlays.map((item) => {
              if (item.kind === 'text') {
                return (
                  <div
                    key={item.id}
                    style={{
                      left: `${item.x * 100}%`,
                      top: `${item.y * 100}%`,
                      color: item.color,
                      fontSize: `${item.fontSize}px`,
                    }}
                    className="absolute font-bold leading-none pointer-events-none"
                  >
                    {item.text}
                  </div>
                );
              }
              if (item.kind === 'sign' && item.sigDataUrl) {
                return (
                  <img
                    key={item.id}
                    src={item.sigDataUrl}
                    alt="Signature"
                    style={{
                      left: `${item.x * 100}%`,
                      top: `${item.y * 100}%`,
                      width: `${item.w * 100}%`,
                      height: `${item.h * 100}%`,
                    }}
                    className="absolute object-contain pointer-events-none"
                  />
                );
              }
              return (
                <div
                  key={item.id}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: `${item.w * 100}%`,
                    height: `${item.h * 100}%`,
                  }}
                  className={`absolute pointer-events-none ${
                    item.kind === 'redact'
                      ? 'bg-black'
                      : item.kind === 'underline'
                        ? 'border-b-2 border-[var(--accent)]'
                        : 'bg-yellow-300/45'
                  }`}
                />
              );
            })}

            {/* Active drag preview */}
            {dragStart && dragCurr && (
              <div
                style={{
                  left: `${Math.min(dragStart.x, dragCurr.x) * 100}%`,
                  top: `${Math.min(dragStart.y, dragCurr.y) * 100}%`,
                  width: `${Math.abs(dragCurr.x - dragStart.x) * 100}%`,
                  height: `${Math.abs(dragCurr.y - dragStart.y) * 100}%`,
                }}
                className={`absolute border border-dashed pointer-events-none ${
                  mode === 'redact'
                    ? 'bg-black/75 border-white'
                    : 'bg-yellow-300/40 border-amber-500'
                }`}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- WATERMARK / PAGE NUMBERS / HEADER & FOOTER ---------------- */
export const PdfStampTool: React.FC<{
  mode: 'watermark' | 'numbers' | 'header-footer';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);

  // Watermark state
  const [wmText, setWmText] = useState('CONFIDENTIAL');
  const [wmOpacity, setWmOpacity] = useState(0.25);
  const [wmSize, setWmSize] = useState(44);
  const [wmAngle, setWmAngle] = useState(-35);
  const [wmColor, setWmColor] = useState('#EB5219');

  // Page numbers state
  const [numPos, setNumPos] = useState<'bottom-center' | 'bottom-right' | 'top-right'>('bottom-center');
  const [numFormat, setNumFormat] = useState<'n' | 'n-of-total' | 'page-n-of-total'>('n-of-total');

  // Header/Footer state
  const [headerText, setHeaderText] = useState('Internal Document');
  const [footerText, setFooterText] = useState('Page {page} of {pages}');

  const [status, setStatus] = useState<string | null>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const applyAndDownload = async () => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    const total = doc.getPageCount();

    doc.getPages().forEach((page, idx) => {
      const { width, height } = page.getSize();
      const pageNo = idx + 1;

      if (mode === 'watermark' && wmText.trim()) {
        const textW = font.widthOfTextAtSize(wmText, wmSize);
        page.drawText(wmText, {
          x: width / 2 - textW / 2.4,
          y: height / 2,
          size: wmSize,
          font,
          color: hexToRgbNorm(wmColor),
          opacity: wmOpacity,
          rotate: degrees(wmAngle),
        });
      } else if (mode === 'numbers') {
        const label =
          numFormat === 'n'
            ? `${pageNo}`
            : numFormat === 'n-of-total'
              ? `${pageNo} / ${total}`
              : `Page ${pageNo} of ${total}`;
        const sz = 11;
        const tw = font.widthOfTextAtSize(label, sz);
        const x =
          numPos === 'bottom-center'
            ? width / 2 - tw / 2
            : width - tw - 32;
        const y = numPos === 'top-right' ? height - 28 : 24;
        page.drawText(label, { x, y, size: sz, font, color: rgb(0.25, 0.25, 0.25) });
      } else if (mode === 'header-footer') {
        const fmt = (t: string) =>
          t.replace(/\{page\}/g, String(pageNo)).replace(/\{pages\}/g, String(total));
        if (headerText.trim()) {
          const hStr = fmt(headerText);
          const hw = font.widthOfTextAtSize(hStr, 10);
          page.drawText(hStr, {
            x: width / 2 - hw / 2,
            y: height - 26,
            size: 10,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
        }
        if (footerText.trim()) {
          const fStr = fmt(footerText);
          const fw = font.widthOfTextAtSize(fStr, 10);
          page.drawText(fStr, {
            x: width / 2 - fw / 2,
            y: 22,
            size: 10,
            font,
            color: rgb(0.3, 0.3, 0.3),
          });
        }
      }
    });

    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `${mode}-${file.name}`
    );
    setStatus(`Applied ${mode} across ${total} pages.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          mode === 'watermark'
            ? 'Drop a PDF to stamp a watermark'
            : mode === 'numbers'
              ? 'Drop a PDF to add page numbers'
              : 'Drop a PDF to add headers and footers'
        }
        hint="Vector text stamping via pdf-lib · Runs locally in your browser"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      {mode === 'watermark' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Watermark Text
            </span>
            <input
              type="text"
              value={wmText}
              onChange={(e) => setWmText(e.target.value)}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Color & Opacity ({Math.round(wmOpacity * 100)}%)
            </span>
            <div className="flex items-center gap-3">
              <input type="color" value={wmColor} onChange={(e) => setWmColor(e.target.value)} />
              <input
                type="range"
                min={0.08}
                max={0.9}
                step={0.02}
                value={wmOpacity}
                onChange={(e) => setWmOpacity(Number(e.target.value))}
                className="flex-1"
              />
            </div>
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Font Size ({wmSize}pt)
            </span>
            <input
              type="range"
              min={16}
              max={84}
              value={wmSize}
              onChange={(e) => setWmSize(Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Rotation ({wmAngle}°)
            </span>
            <input
              type="range"
              min={-60}
              max={60}
              value={wmAngle}
              onChange={(e) => setWmAngle(Number(e.target.value))}
              className="w-full"
            />
          </label>
        </div>
      )}

      {mode === 'numbers' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Position
            </span>
            <select
              value={numPos}
              onChange={(e) =>
                setNumPos(e.target.value as 'bottom-center' | 'bottom-right' | 'top-right')
              }
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            >
              <option value="bottom-center" className="bg-[var(--surface-plate)]">Bottom Center</option>
              <option value="bottom-right" className="bg-[var(--surface-plate)]">Bottom Right</option>
              <option value="top-right" className="bg-[var(--surface-plate)]">Top Right</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Format
            </span>
            <select
              value={numFormat}
              onChange={(e) =>
                setNumFormat(e.target.value as 'n' | 'n-of-total' | 'page-n-of-total')
              }
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            >
              <option value="n" className="bg-[var(--surface-plate)]">1, 2, 3</option>
              <option value="n-of-total" className="bg-[var(--surface-plate)]">1 / 10</option>
              <option value="page-n-of-total" className="bg-[var(--surface-plate)]">Page 1 of 10</option>
            </select>
          </label>
        </div>
      )}

      {mode === 'header-footer' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Header (supports {'{page}'}, {'{pages}'})
            </span>
            <input
              type="text"
              value={headerText}
              onChange={(e) => setHeaderText(e.target.value)}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Footer (supports {'{page}'}, {'{pages}'})
            </span>
            <input
              type="text"
              value={footerText}
              onChange={(e) => setFooterText(e.target.value)}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void applyAndDownload()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Apply & Download PDF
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

/* ---------------- CROP / RESIZE & FLATTEN / GRAYSCALE ---------------- */
export const PdfCropResizeTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [margins, setMargins] = useState({ top: 20, right: 20, bottom: 20, left: 20 });
  const [status, setStatus] = useState<string | null>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const applyCrop = async () => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    doc.getPages().forEach((page) => {
      const { width, height } = page.getSize();
      const cw = Math.max(40, width - margins.left - margins.right);
      const ch = Math.max(40, height - margins.top - margins.bottom);
      page.setCropBox(margins.left, margins.bottom, cw, ch);
    });
    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `cropped-${file.name}`);
    setStatus('Applied CropBox margins to all pages.');
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to trim margins or crop pages"
        hint="Adjust Top, Right, Bottom, and Left inset in points (pt)"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
          <label key={side} className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {side} trim (pt)
            </span>
            <input
              type="number"
              min={0}
              max={300}
              value={margins[side]}
              onChange={(e) =>
                setMargins((p) => ({ ...p, [side]: Math.max(0, Number(e.target.value)) }))
              }
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={() => void applyCrop()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Crop & Download PDF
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

export const PdfFlattenGrayscaleTool: React.FC<{
  grayscaleDefault?: boolean;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ grayscaleDefault = false, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [grayscale, setGrayscale] = useState(grayscaleDefault);
  const [scale, setScale] = useState(1.8);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const processPdf = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setStatus(null);
    try {
      const doc = await loadPdfJsDoc(bytes);
      const canvases: HTMLCanvasElement[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        canvases.push(await renderPageToCanvas(doc, i, scale, grayscale));
      }
      await doc.cleanup();
      const out = await buildPdfFromCanvases(canvases, 0.88);
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `${grayscale ? 'grayscale' : 'flattened'}-${file.name}`
      );
      setStatus(
        `${grayscale ? 'Converted to grayscale' : 'Flattened'} across ${canvases.length} pages.`
      );
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          grayscaleDefault
            ? 'Drop a PDF to convert pages to monochrome grayscale'
            : 'Drop a PDF to flatten layers, forms, and annotations'
        }
        hint="Renders crisp pages locally via PDF.js and rebuilds a flat PDF"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={grayscale}
            onChange={(e) => setGrayscale(e.target.checked)}
          />
          <span>Convert to Grayscale (B&amp;W)</span>
        </label>

        <select
          value={scale}
          onChange={(e) => setScale(Number(e.target.value))}
          className="glass-pill rounded px-3 py-1.5 text-xs bg-transparent"
        >
          <option value={1.3} className="bg-[var(--surface-plate)]">Standard (~96 DPI)</option>
          <option value={1.8} className="bg-[var(--surface-plate)]">High (~130 DPI)</option>
          <option value={2.5} className="bg-[var(--surface-plate)]">Print (~180 DPI)</option>
        </select>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => void processPdf()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          {busy ? 'Processing...' : grayscale ? 'Convert & Download' : 'Flatten & Download'}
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


/* ---------------- PDF SCREENSHOT (REGION CAPTURE TO PNG) ---------------- */
export const PdfScreenshotTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurr, setDragCurr] = useState<{ x: number; y: number } | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    const buf = new Uint8Array(await f.arrayBuffer());
    const doc = await loadPdfJsDoc(buf);
    setFile(f);
    setBytes(buf);
    setNumPages(doc.numPages);
    setPageNum(1);
    setStatus('Drag any box on the page to capture a high-DPI PNG screenshot.');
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
      const rendered = await renderPageToCanvas(doc, pageNum, 2);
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
  }, [bytes, pageNum]);

  const rel = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  const finishCapture = () => {
    if (!dragStart || !dragCurr || !canvasRef.current || !file) return;
    const x = Math.min(dragStart.x, dragCurr.x);
    const y = Math.min(dragStart.y, dragCurr.y);
    const w = Math.abs(dragCurr.x - dragStart.x);
    const h = Math.abs(dragCurr.y - dragStart.y);
    setDragStart(null);
    setDragCurr(null);
    if (w < 0.02 || h < 0.02) return;

    const src = canvasRef.current;
    const sx = Math.floor(x * src.width);
    const sy = Math.floor(y * src.height);
    const sw = Math.max(1, Math.floor(w * src.width));
    const sh = Math.max(1, Math.floor(h * src.height));

    const crop = document.createElement('canvas');
    crop.width = sw;
    crop.height = sh;
    crop.getContext('2d')?.drawImage(src, sx, sy, sw, sh, 0, 0, sw, sh);
    crop.toBlob((blob) => {
      if (blob) {
        downloadBlob(blob, `capture-p${pageNum}-${file.name.replace(/\.pdf$/i, '')}.png`);
        setStatus(`Captured ${sw}×${sh}px PNG region from page ${pageNum}.`);
      }
    }, 'image/png');
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to capture any page region as a crisp PNG"
        hint="Drag a box over diagrams, tables, or signatures to export at 2x resolution"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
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
            PAGE {pageNum} / {numPages}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => p + 1)}
            className="glass-pill rounded p-1.5 disabled:opacity-40"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <Camera className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span className="text-xs text-[var(--text-secondary)]">
            {status}
          </span>
        </div>
      </div>

      <div className="glass-recessed rounded-md p-4 flex justify-center overflow-auto max-h-[580px]">
        <div
          onMouseDown={(e) => {
            const p = rel(e);
            setDragStart(p);
            setDragCurr(p);
          }}
          onMouseMove={(e) => {
            if (dragStart) setDragCurr(rel(e));
          }}
          onMouseUp={finishCapture}
          className="relative inline-block select-none cursor-crosshair border border-[var(--border-plate)] bg-white"
        >
          <canvas ref={canvasRef} className="block max-w-full h-auto" />
          {dragStart && dragCurr && (
            <div
              style={{
                left: `${Math.min(dragStart.x, dragCurr.x) * 100}%`,
                top: `${Math.min(dragStart.y, dragCurr.y) * 100}%`,
                width: `${Math.abs(dragCurr.x - dragStart.x) * 100}%`,
                height: `${Math.abs(dragCurr.y - dragStart.y) * 100}%`,
              }}
              className="absolute border-2 border-dashed border-[var(--accent)] bg-[var(--accent)]/15 pointer-events-none"
            />
          )}
        </div>
      </div>
    </div>
  );
};
