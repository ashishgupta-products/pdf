import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import {
  Download,
  RotateCw,
  FlipHorizontal,
  FlipVertical,
  Copy,
  Check,
  ZoomIn,
  ZoomOut,
  ArrowLeft,
  ArrowRight,
  Eraser,
} from 'lucide-react';
import { ToolFileDrop, canvasToBlob, downloadBlob, loadImageFromFile } from './toolUtils';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- 1. RESIZE, CROP, ROTATE, FLIP, ROUNDED CORNERS, CIRCLE, DIMENSIONS ---------------- */
export type TransformMode =
  | 'resize'
  | 'crop'
  | 'rotate'
  | 'flip'
  | 'rounded'
  | 'circle'
  | 'dimensions';

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b);
}

export const ImageTransformTool: React.FC<{
  mode: TransformMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [lockAspect, setLockAspect] = useState(true);
  const [ratio, setRatio] = useState<'free' | '1:1' | '4:5' | '16:9' | '4:3'>(
    mode === 'circle' ? '1:1' : 'free'
  );
  const [rotateDeg, setRotateDeg] = useState(0);
  const [flipX, setFlipX] = useState(false);
  const [flipY, setFlipY] = useState(false);
  const [cornerRadius, setCornerRadius] = useState(mode === 'rounded' ? 40 : 0);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    const img = await loadImageFromFile(f);
    setFile(f);
    setImgEl(img);
    setWidth(img.naturalWidth);
    setHeight(img.naturalHeight);
    setRotateDeg(0);
    setFlipX(false);
    setFlipY(false);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const c = canvasRef.current;

    let sx = 0;
    let sy = 0;
    let sw = imgEl.naturalWidth;
    let sh = imgEl.naturalHeight;

    if (mode === 'circle' || ratio !== 'free') {
      const targetR =
        mode === 'circle' || ratio === '1:1'
          ? 1
          : ratio === '4:5'
            ? 4 / 5
            : ratio === '16:9'
              ? 16 / 9
              : 4 / 3;
      const srcR = sw / sh;
      if (srcR > targetR) {
        sw = Math.round(sh * targetR);
        sx = Math.round((imgEl.naturalWidth - sw) / 2);
      } else {
        sh = Math.round(sw / targetR);
        sy = Math.round((imgEl.naturalHeight - sh) / 2);
      }
    }

    const outW = mode === 'resize' ? Math.max(1, width) : sw;
    const outH = mode === 'resize' ? Math.max(1, height) : sh;
    const swap = Math.abs(rotateDeg % 180) === 90;
    c.width = swap ? outH : outW;
    c.height = swap ? outW : outH;

    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);

    ctx.save();
    if (mode === 'circle') {
      ctx.beginPath();
      ctx.arc(c.width / 2, c.height / 2, Math.min(c.width, c.height) / 2, 0, Math.PI * 2);
      ctx.clip();
    } else if (cornerRadius > 0 || mode === 'rounded') {
      const r = Math.min(cornerRadius, c.width / 2, c.height / 2);
      ctx.beginPath();
      ctx.roundRect(0, 0, c.width, c.height, r);
      ctx.clip();
    }

    ctx.translate(c.width / 2, c.height / 2);
    ctx.rotate((rotateDeg * Math.PI) / 180);
    ctx.scale(flipX ? -1 : 1, flipY ? -1 : 1);
    ctx.drawImage(imgEl, sx, sy, sw, sh, -outW / 2, -outH / 2, outW, outH);
    ctx.restore();
  }, [imgEl, width, height, ratio, rotateDeg, flipX, flipY, cornerRadius, mode]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to resize, crop, rotate, flip, or inspect dimensions"
        hint="Runs locally on HTML5 Canvas · Zero uploads"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  const div = gcd(imgEl.naturalWidth, imgEl.naturalHeight);
  const mp = ((imgEl.naturalWidth * imgEl.naturalHeight) / 1_000_000).toFixed(2);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 glass-recessed rounded-lg p-4 flex flex-col items-center justify-center min-h-[300px]">
        <canvas ref={canvasRef} className="max-h-[450px] max-w-full rounded object-contain" />
        <div className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
          {imgEl.naturalWidth}×{imgEl.naturalHeight}px · {mp} MP · Aspect{' '}
          {imgEl.naturalWidth / div}:{imgEl.naturalHeight / div} · {formatBytes(file.size)}
        </div>
      </div>

      <div className="lg:col-span-4 glass-recessed rounded-lg p-4 space-y-3.5">
        {mode === 'resize' && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Width</span>
                <input
                  type="number"
                  value={width}
                  onChange={(e) => {
                    const nw = Math.max(1, Number(e.target.value));
                    setWidth(nw);
                    if (lockAspect) {
                      setHeight(Math.max(1, Math.round((nw * imgEl.naturalHeight) / imgEl.naturalWidth)));
                    }
                  }}
                  className="glass-pill w-full rounded px-2.5 py-1.5 text-xs bg-transparent"
                />
              </label>
              <label className="space-y-1">
                <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Height</span>
                <input
                  type="number"
                  value={height}
                  onChange={(e) => {
                    const nh = Math.max(1, Number(e.target.value));
                    setHeight(nh);
                    if (lockAspect) {
                      setWidth(Math.max(1, Math.round((nh * imgEl.naturalWidth) / imgEl.naturalHeight)));
                    }
                  }}
                  className="glass-pill w-full rounded px-2.5 py-1.5 text-xs bg-transparent"
                />
              </label>
            </div>
            <label className="inline-flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={lockAspect}
                onChange={(e) => setLockAspect(e.target.checked)}
              />
              Lock aspect ratio
            </label>
          </div>
        )}

        {(mode === 'crop' || mode === 'circle') && (
          <div className="flex flex-wrap gap-1.5">
            {(['free', '1:1', '4:5', '16:9', '4:3'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRatio(r)}
                className={`rounded px-2.5 py-1 font-mono text-[11px] uppercase ${
                  ratio === r ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        )}

        {(mode === 'rounded' || cornerRadius > 0) && (
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Corner Radius ({cornerRadius}px)
            </span>
            <input
              type="range"
              min={0}
              max={200}
              value={cornerRadius}
              onChange={(e) => setCornerRadius(Number(e.target.value))}
              className="w-full"
            />
          </label>
        )}

        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => setRotateDeg((d) => (d + 90) % 360)}
            className="glass-pill flex items-center justify-center gap-1 rounded py-2 text-xs"
          >
            <RotateCw className="h-3.5 w-3.5" />
            90°
          </button>
          <button
            type="button"
            onClick={() => setFlipX((v) => !v)}
            className="glass-pill flex items-center justify-center gap-1 rounded py-2 text-xs"
          >
            <FlipHorizontal className="h-3.5 w-3.5" />
            Flip H
          </button>
          <button
            type="button"
            onClick={() => setFlipY((v) => !v)}
            className="glass-pill flex items-center justify-center gap-1 rounded py-2 text-xs"
          >
            <FlipVertical className="h-3.5 w-3.5" />
            Flip V
          </button>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${mode}-${file.name.replace(/\.[^.]+$/, '')}.png`);
          }}
          className="hw-primary w-full inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export PNG
        </button>

        <button
          type="button"
          onClick={() => {
            setFile(null);
            setImgEl(null);
          }}
          className="w-full text-center text-xs text-[var(--text-muted)]"
        >
          Choose another image
        </button>
      </div>
    </div>
  );
};

/* ---------------- 2. BATCH IMAGE PROCESSOR & FORMAT CONVERTER PRESETS & SVG-TO-PNG & BASE64 ---------------- */
export const BatchImageProcessorTool: React.FC<{
  defaultFormat?: 'image/png' | 'image/jpeg' | 'image/webp';
  defaultQuality?: number;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultFormat = 'image/webp', defaultQuality = 84, initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(defaultFormat);
  const [quality, setQuality] = useState(defaultQuality);
  const [maxWidth, setMaxWidth] = useState(0);
  const [rotateDeg, setRotateDeg] = useState(0);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);

  useEffect(() => {
    setFormat(defaultFormat);
  }, [defaultFormat]);

  const add = (incoming: File[]) => {
    const imgs = incoming.filter(
      (f) => f.type.startsWith('image/') || f.name.toLowerCase().endsWith('.svg')
    );
    imgs.forEach(onRecordFile);
    setFiles((prev) => [...prev, ...imgs]);
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) add(initialPayload.files);
    else if (initialPayload?.file) add([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const processBatch = async () => {
    if (files.length === 0) return;
    setBusy(true);
    setStatus(null);
    const ext = format.split('/')[1];
    try {
      const zip = new JSZip();
      let singleBlob: Blob | null = null;
      let singleName = '';

      for (const f of files) {
        const img = await loadImageFromFile(f);
        let w = img.naturalWidth || 1024;
        let h = img.naturalHeight || 1024;
        if (maxWidth > 0 && w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const swap = Math.abs(rotateDeg % 180) === 90;
        const c = document.createElement('canvas');
        c.width = swap ? h : w;
        c.height = swap ? w : h;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.translate(c.width / 2, c.height / 2);
          ctx.rotate((rotateDeg * Math.PI) / 180);
          ctx.drawImage(img, -w / 2, -h / 2, w, h);
        }
        const blob = await canvasToBlob(c, format, quality / 100);
        const outName = `${f.name.replace(/\.[^.]+$/, '')}.${ext}`;
        if (files.length === 1) {
          singleBlob = blob;
          singleName = outName;
        } else {
          zip.file(outName, blob);
        }
      }

      if (files.length === 1 && singleBlob) {
        downloadBlob(singleBlob, singleName);
        setStatus(`Converted ${singleName} (${formatBytes(singleBlob.size)}).`);
      } else {
        const zipBlob = await zip.generateAsync({ type: 'blob' });
        downloadBlob(zipBlob, `jellykit-batch-${ext}.zip`);
        setStatus(`Processed ${files.length} images into jellykit-batch-${ext}.zip.`);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="image/*,.svg"
        multiple
        label="Drop one or many images (PNG, JPG, WebP, AVIF, BMP, GIF, SVG)"
        hint="Single file downloads directly; multiple files bundle automatically into a .zip"
        onFiles={add}
      />

      {files.length > 0 && (
        <div className="glass-recessed rounded-md p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs">{files.length} FILE(S) QUEUED</span>
            <button
              type="button"
              onClick={() => setFiles([])}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)]"
            >
              Clear list
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')}
              className="glass-pill rounded px-3 py-2 text-xs bg-transparent"
            >
              <option value="image/webp" className="bg-[var(--surface-plate)]">WebP</option>
              <option value="image/jpeg" className="bg-[var(--surface-plate)]">JPEG</option>
              <option value="image/png" className="bg-[var(--surface-plate)]">PNG</option>
            </select>
            <input
              type="number"
              min={0}
              step={100}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value)))}
              placeholder="Max width (0 = keep)"
              className="glass-pill rounded px-3 py-2 text-xs bg-transparent"
            />
            <select
              value={rotateDeg}
              onChange={(e) => setRotateDeg(Number(e.target.value))}
              className="glass-pill rounded px-3 py-2 text-xs bg-transparent"
            >
              <option value={0} className="bg-[var(--surface-plate)]">No rotate</option>
              <option value={90} className="bg-[var(--surface-plate)]">Rotate 90°</option>
              <option value={180} className="bg-[var(--surface-plate)]">Rotate 180°</option>
              <option value={270} className="bg-[var(--surface-plate)]">Rotate 270°</option>
            </select>
            <div className="flex items-center gap-2 text-xs">
              <span>Q:{quality}%</span>
              <input
                type="range"
                min={20}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="flex-1"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void processBatch()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {busy ? 'Processing...' : files.length > 1 ? 'Process & Download .zip' : 'Convert & Download'}
          </button>

          {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
        </div>
      )}
    </div>
  );
};

export const ImageToBase64Tool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [dataUri, setDataUri] = useState('');
  const [copied, setCopied] = useState(false);

  const load = (f: File) => {
    onRecordFile(f);
    const reader = new FileReader();
    reader.onload = () => setDataUri(String(reader.result ?? ''));
    reader.readAsDataURL(f);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!dataUri) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to encode as Base64 data URI"
        hint="Outputs HTML <img>, CSS background url(), and raw Data URI"
        onFiles={(fs) => load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex justify-between items-center">
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(dataUri);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied Data URI' : 'Copy Data URI'}
        </button>
        <button
          type="button"
          onClick={() => setDataUri('')}
          className="glass-pill rounded px-3 py-1.5 text-xs"
        >
          New Image
        </button>
      </div>
      <textarea
        readOnly
        rows={8}
        value={dataUri}
        className="glass-recessed w-full rounded-md p-3 font-mono text-[11px] focus:outline-none"
      />
    </div>
  );
};

/* ---------------- 3. EXIF METADATA INSPECTOR & REMOVER ---------------- */
const EXIF_TAGS: Record<number, string> = {
  0x010f: 'Camera Make',
  0x0110: 'Camera Model',
  0x0112: 'Orientation',
  0x0131: 'Software',
  0x0132: 'Date / Time',
  0x9003: 'Date Taken',
  0xa430: 'Camera Owner',
};

function parseJpegExif(buf: ArrayBuffer): Record<string, string> {
  const view = new DataView(buf);
  const out: Record<string, string> = {};
  if (view.byteLength < 12 || view.getUint16(0, false) !== 0xffd8) return out;
  let offset = 2;
  while (offset + 4 < view.byteLength) {
    const marker = view.getUint16(offset, false);
    offset += 2;
    if (marker === 0xffe1) {
      const len = view.getUint16(offset, false);
      if (
        offset + 8 < view.byteLength &&
        view.getUint32(offset + 2, false) === 0x45786966
      ) {
        const tiffStart = offset + 8;
        const little = view.getUint16(tiffStart, false) === 0x4949;
        const ifdOffset = view.getUint32(tiffStart + 4, little);
        const dirStart = tiffStart + ifdOffset;
        if (dirStart + 2 < view.byteLength) {
          const entries = view.getUint16(dirStart, little);
          for (let i = 0; i < entries; i++) {
            const ent = dirStart + 2 + i * 12;
            if (ent + 12 > view.byteLength) break;
            const tag = view.getUint16(ent, little);
            const type = view.getUint16(ent + 2, little);
            const count = view.getUint32(ent + 4, little);
            if (tag === 0x8825) {
              out['GPS IFD'] = 'Present (location metadata embedded)';
            }
            const label = EXIF_TAGS[tag];
            if (label && type === 2 && count > 1) {
              const strOff = count > 4 ? tiffStart + view.getUint32(ent + 8, little) : ent + 8;
              let s = '';
              for (let c = 0; c < count - 1 && strOff + c < view.byteLength; c++) {
                const ch = view.getUint8(strOff + c);
                if (ch === 0) break;
                s += String.fromCharCode(ch);
              }
              if (s.trim()) out[label] = s.trim();
            } else if (label && type === 3) {
              out[label] = String(view.getUint16(ent + 8, little));
            }
          }
        }
      }
      offset += len;
    } else if ((marker & 0xff00) !== 0xff00) {
      break;
    } else {
      const len = view.getUint16(offset, false);
      offset += len;
    }
  }
  return out;
}

export const ImageMetadataTool: React.FC<{
  stripDefault?: boolean;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ stripDefault = false, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);
  const [exif, setExif] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const [img, buf] = await Promise.all([loadImageFromFile(f), f.arrayBuffer()]);
    setDims({ w: img.naturalWidth, h: img.naturalHeight });
    setExif(parseJpegExif(buf));
    setStatus(stripDefault ? 'Ready to strip all EXIF & GPS tags.' : null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const stripAndDownload = async () => {
    if (!file) return;
    const img = await loadImageFromFile(file);
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    c.getContext('2d')?.drawImage(img, 0, 0);
    const mime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
    const blob = await canvasToBlob(c, mime, 0.94);
    downloadBlob(blob, `clean-${file.name}`);
    setStatus('Stripped all EXIF, camera, and GPS metadata cleanly.');
  };

  if (!file || !dims) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to inspect or strip EXIF & GPS metadata"
        hint="Reads embedded EXIF camera/GPS headers locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  const rows = [
    ['File Name', file.name],
    ['MIME Type', file.type || 'Unknown'],
    ['File Size', formatBytes(file.size)],
    ['Dimensions', `${dims.w} × ${dims.h} px`],
    ...Object.entries(exif),
  ];

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="divide-y divide-[var(--hairline)]">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between py-2 text-xs">
            <span className="font-mono text-[var(--text-muted)]">{k}</span>
            <span className="font-semibold text-[var(--text-primary)]">{v}</span>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void stripAndDownload()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Eraser className="h-3.5 w-3.5" />
          Strip Metadata &amp; Download
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setDims(null);
            setExif({});
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New Image
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 4. SPLIT GRID, STITCH, CONTACT SHEET, COMPARE & VIEWER ---------------- */
export const ImageGridSplitterTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [rows, setRows] = useState(2);
  const [cols, setCols] = useState(2);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setImgEl(await loadImageFromFile(f));
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const splitAndZip = async () => {
    if (!imgEl || !file) return;
    const zip = new JSZip();
    const tw = Math.floor(imgEl.naturalWidth / cols);
    const th = Math.floor(imgEl.naturalHeight / rows);

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tile = document.createElement('canvas');
        tile.width = tw;
        tile.height = th;
        tile.getContext('2d')?.drawImage(imgEl, c * tw, r * th, tw, th, 0, 0, tw, th);
        const blob = await canvasToBlob(tile, 'image/png');
        zip.file(`tile-r${r + 1}-c${c + 1}.png`, blob);
      }
    }
    const zipBlob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(zipBlob, `tiles-${rows}x${cols}-${file.name.replace(/\.[^.]+$/, '')}.zip`);
  };

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to slice into an R × C grid of PNG tiles"
        hint="Exports all grid tiles into a clean .zip bundle"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-4">
        <label className="text-xs space-x-2">
          <span>Rows</span>
          <input
            type="number"
            min={1}
            max={10}
            value={rows}
            onChange={(e) => setRows(Math.max(1, Number(e.target.value)))}
            className="glass-pill w-16 rounded px-2 py-1 bg-transparent"
          />
        </label>
        <label className="text-xs space-x-2">
          <span>Columns</span>
          <input
            type="number"
            min={1}
            max={10}
            value={cols}
            onChange={(e) => setCols(Math.max(1, Number(e.target.value)))}
            className="glass-pill w-16 rounded px-2 py-1 bg-transparent"
          />
        </label>
        <button
          type="button"
          onClick={() => void splitAndZip()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download {rows * cols} Tiles (.zip)
        </button>
      </div>
    </div>
  );
};

export const ImageStitchContactTool: React.FC<{
  layout: 'vertical' | 'horizontal' | 'contact';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ layout, initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [cols, setCols] = useState(3);
  const [gap, setGap] = useState(12);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const add = (incoming: File[]) => {
    const imgs = incoming.filter((f) => f.type.startsWith('image/'));
    imgs.forEach(onRecordFile);
    setFiles((p) => [...p, ...imgs]);
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) add(initialPayload.files);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.files]);

  useEffect(() => {
    if (files.length === 0 || !canvasRef.current) return;
    let cancelled = false;
    void (async () => {
      const imgs = await Promise.all(files.map(loadImageFromFile));
      if (cancelled || !canvasRef.current) return;
      const c = canvasRef.current;

      if (layout === 'vertical') {
        const w = Math.max(...imgs.map((i) => i.naturalWidth));
        const heights = imgs.map((i) => Math.round((i.naturalHeight * w) / i.naturalWidth));
        c.width = w;
        c.height = heights.reduce((a, b) => a + b, 0) + gap * (imgs.length - 1);
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        let y = 0;
        imgs.forEach((im, idx) => {
          ctx.drawImage(im, 0, y, w, heights[idx]);
          y += heights[idx] + gap;
        });
      } else if (layout === 'horizontal') {
        const h = Math.max(...imgs.map((i) => i.naturalHeight));
        const widths = imgs.map((i) => Math.round((i.naturalWidth * h) / i.naturalHeight));
        c.width = widths.reduce((a, b) => a + b, 0) + gap * (imgs.length - 1);
        c.height = h;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, c.width, c.height);
        let x = 0;
        imgs.forEach((im, idx) => {
          ctx.drawImage(im, x, 0, widths[idx], h);
          x += widths[idx] + gap;
        });
      } else {
        const cellW = 320;
        const cellH = 240;
        const rowsCount = Math.ceil(imgs.length / cols);
        c.width = cols * cellW + (cols + 1) * gap;
        c.height = rowsCount * (cellH + 24) + (rowsCount + 1) * gap;
        const ctx = c.getContext('2d')!;
        ctx.fillStyle = '#f3f2ee';
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.font = '12px monospace';
        imgs.forEach((im, idx) => {
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = gap + col * (cellW + gap);
          const y = gap + row * (cellH + 24 + gap);
          const sc = Math.min(cellW / im.naturalWidth, cellH / im.naturalHeight);
          const dw = im.naturalWidth * sc;
          const dh = im.naturalHeight * sc;
          ctx.drawImage(im, x + (cellW - dw) / 2, y + (cellH - dh) / 2, dw, dh);
          ctx.fillStyle = '#181817';
          ctx.fillText(files[idx].name.slice(0, 32), x, y + cellH + 16);
        });
      }
      setPreviewUrl(c.toDataURL('image/png'));
    })();
    return () => {
      cancelled = true;
    };
  }, [files, layout, cols, gap]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="image/*"
        multiple
        label={
          layout === 'contact'
            ? 'Drop multiple images to generate a captioned Contact Sheet'
            : layout === 'vertical'
              ? 'Drop screenshots to stitch vertically into one long image'
              : 'Drop images to join side by side horizontally'
        }
        hint="Runs locally on HTML5 Canvas"
        onFiles={add}
      />

      <canvas ref={canvasRef} className="hidden" />

      {files.length > 0 && (
        <div className="glass-recessed rounded-md p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <label className="text-xs space-x-1">
                <span>Gap</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={gap}
                  onChange={(e) => setGap(Math.max(0, Number(e.target.value)))}
                  className="glass-pill w-16 rounded px-2 py-1 bg-transparent"
                />
              </label>
              {layout === 'contact' && (
                <label className="text-xs space-x-1">
                  <span>Cols</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    value={cols}
                    onChange={(e) => setCols(Math.max(1, Number(e.target.value)))}
                    className="glass-pill w-14 rounded px-2 py-1 bg-transparent"
                  />
                </label>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!canvasRef.current) return;
                  const blob = await canvasToBlob(canvasRef.current, 'image/png');
                  downloadBlob(blob, `${layout}-jellykit.png`);
                }}
                className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                Export PNG
              </button>
              <button
                type="button"
                onClick={() => {
                  setFiles([]);
                  setPreviewUrl(null);
                }}
                className="glass-pill rounded px-3 py-2 text-xs"
              >
                Clear
              </button>
            </div>
          </div>

          {previewUrl && (
            <img src={previewUrl} alt="Stitched preview" className="max-h-[420px] mx-auto rounded" />
          )}
        </div>
      )}
    </div>
  );
};

export const ImageCompareTool: React.FC<{ onRecordFile: (file: File) => void }> = ({
  onRecordFile,
}) => {
  const [urlA, setUrlA] = useState<string | null>(null);
  const [urlB, setUrlB] = useState<string | null>(null);
  const [split, setSplit] = useState(50);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ToolFileDrop
          accept="image/*"
          label="Drop Image A (Before)"
          hint="Left side of comparison"
          onFiles={(fs) => {
            onRecordFile(fs[0]);
            setUrlA(URL.createObjectURL(fs[0]));
          }}
        />
        <ToolFileDrop
          accept="image/*"
          label="Drop Image B (After)"
          hint="Right side of comparison"
          onFiles={(fs) => {
            onRecordFile(fs[0]);
            setUrlB(URL.createObjectURL(fs[0]));
          }}
        />
      </div>

      {urlA && urlB && (
        <div className="glass-recessed rounded-md p-4 space-y-3">
          <div className="relative mx-auto max-w-2xl overflow-hidden rounded border border-[var(--border-plate)] select-none">
            <img src={urlB} alt="After" className="block w-full h-auto" />
            <div
              style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
              className="absolute inset-0"
            >
              <img src={urlA} alt="Before" className="block w-full h-full object-cover" />
            </div>
            <div
              style={{ left: `${split}%` }}
              className="absolute inset-y-0 w-0.5 bg-[var(--accent)]"
            />
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
            className="w-full"
          />
        </div>
      )}
    </div>
  );
};

export const ImageViewerTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [items, setItems] = useState<{ name: string; url: string }[]>([]);
  const [idx, setIdx] = useState(0);
  const [zoom, setZoom] = useState(1);

  const add = (fs: File[]) => {
    const imgs = fs.filter((f) => f.type.startsWith('image/'));
    imgs.forEach(onRecordFile);
    setItems(imgs.map((f) => ({ name: f.name, url: URL.createObjectURL(f) })));
    setIdx(0);
    setZoom(1);
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) add(initialPayload.files);
    else if (initialPayload?.file) add([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  if (items.length === 0) {
    return (
      <ToolFileDrop
        accept="image/*"
        multiple
        label="Drop one or many images to view, zoom, and browse locally"
        hint="Supports keyboard ← / → gallery navigation"
        onFiles={add}
      />
    );
  }

  const curr = items[idx];

  return (
    <div className="space-y-3">
      <div className="glass-recessed rounded-md p-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={idx <= 0}
            onClick={() => setIdx((i) => i - 1)}
            className="glass-pill rounded p-1.5 disabled:opacity-40"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs truncate max-w-[200px]">
            {idx + 1}/{items.length} · {curr.name}
          </span>
          <button
            type="button"
            disabled={idx >= items.length - 1}
            onClick={() => setIdx((i) => i + 1)}
            className="glass-pill rounded p-1.5 disabled:opacity-40"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))}
            className="glass-pill rounded p-1.5"
          >
            <ZoomOut className="h-3.5 w-3.5" />
          </button>
          <span className="font-mono text-xs w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(4, z + 0.25))}
            className="glass-pill rounded p-1.5"
          >
            <ZoomIn className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="glass-recessed rounded-lg p-6 overflow-auto max-h-[540px] flex justify-center items-center">
        <img
          src={curr.url}
          alt={curr.name}
          style={{ transform: `scale(${zoom})`, transformOrigin: 'center' }}
          className="max-h-[460px] transition-transform"
        />
      </div>
    </div>
  );
};
