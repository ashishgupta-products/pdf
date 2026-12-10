import React, { useState, useEffect, useRef } from 'react';
import { Download, Undo2, Copy, Check } from 'lucide-react';
import { ToolFileDrop, canvasToBlob, downloadBlob, loadImageFromFile } from './toolUtils';
import type { DroppedPayload } from '../types/jellykit';

export type EffectPresetId =
  | 'all'
  | 'filters'
  | 'grayscale'
  | 'sepia'
  | 'invert'
  | 'duotone'
  | 'posterize'
  | 'threshold'
  | 'emboss'
  | 'edge'
  | 'sketch'
  | 'halftone'
  | 'pixelate'
  | 'colorize'
  | 'vignette'
  | 'grain'
  | 'blur'
  | 'sharpen'
  | 'gamma'
  | 'hue'
  | 'solarize';

const EFFECT_OPTIONS: { id: EffectPresetId; label: string }[] = [
  { id: 'grayscale', label: 'Grayscale' },
  { id: 'sepia', label: 'Sepia' },
  { id: 'invert', label: 'Invert' },
  { id: 'duotone', label: 'Duotone' },
  { id: 'posterize', label: 'Posterize' },
  { id: 'threshold', label: 'B&W Threshold' },
  { id: 'emboss', label: 'Emboss' },
  { id: 'edge', label: 'Edge Detect (Sobel)' },
  { id: 'sketch', label: 'Pencil Sketch' },
  { id: 'halftone', label: 'Halftone Dots' },
  { id: 'pixelate', label: 'Pixelate' },
  { id: 'colorize', label: 'Colorize Tint' },
  { id: 'vignette', label: 'Vignette' },
  { id: 'grain', label: 'Film Grain' },
  { id: 'blur', label: 'Blur' },
  { id: 'sharpen', label: 'Sharpen' },
  { id: 'gamma', label: 'Gamma Curve' },
  { id: 'hue', label: 'Hue Shift' },
  { id: 'solarize', label: 'Solarize' },
];

function applyConvolution(
  src: ImageData,
  kernel: number[],
  divisor = 1,
  bias = 0
): ImageData {
  const { width, height, data } = src;
  const out = new ImageData(width, height);
  const dst = out.data;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let r = 0;
      let g = 0;
      let b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const sx = Math.min(width - 1, Math.max(0, x + kx));
          const sy = Math.min(height - 1, Math.max(0, y + ky));
          const idx = (sy * width + sx) * 4;
          const w = kernel[(ky + 1) * 3 + (kx + 1)];
          r += data[idx] * w;
          g += data[idx + 1] * w;
          b += data[idx + 2] * w;
        }
      }
      const di = (y * width + x) * 4;
      dst[di] = Math.min(255, Math.max(0, r / divisor + bias));
      dst[di + 1] = Math.min(255, Math.max(0, g / divisor + bias));
      dst[di + 2] = Math.min(255, Math.max(0, b / divisor + bias));
      dst[di + 3] = data[di + 3];
    }
  }
  return out;
}

function hexRgb(hex: string) {
  const n = parseInt(hex.replace('#', ''), 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

/* ---------------- 1. IMAGE EFFECTS & FILTERS (21 EFFECTS) ---------------- */
export const ImageEffectsTool: React.FC<{
  defaultEffect?: EffectPresetId;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultEffect = 'grayscale', initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [effect, setEffect] = useState<EffectPresetId>(
    defaultEffect === 'all' || defaultEffect === 'filters' ? 'duotone' : defaultEffect
  );
  const [amount, setAmount] = useState(50);
  const [colorA, setColorA] = useState('#181817');
  const [colorB, setColorB] = useState('#EB5219');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    const img = await loadImageFromFile(f);
    setFile(f);
    setImgEl(img);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (defaultEffect !== 'all' && defaultEffect !== 'filters') {
      setEffect(defaultEffect);
    }
  }, [defaultEffect]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = imgEl.naturalWidth;
    canvas.height = imgEl.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (effect === 'blur') {
      ctx.filter = `blur(${Math.max(1, Math.round(amount / 4))}px)`;
      ctx.drawImage(imgEl, 0, 0);
      ctx.filter = 'none';
      return;
    }

    if (effect === 'hue') {
      ctx.filter = `hue-rotate(${Math.round((amount / 100) * 360)}deg)`;
      ctx.drawImage(imgEl, 0, 0);
      ctx.filter = 'none';
      return;
    }

    if (effect === 'pixelate') {
      const block = Math.max(4, Math.round(amount / 2.2));
      const sw = Math.max(1, Math.floor(canvas.width / block));
      const sh = Math.max(1, Math.floor(canvas.height / block));
      const tmp = document.createElement('canvas');
      tmp.width = sw;
      tmp.height = sh;
      tmp.getContext('2d')?.drawImage(imgEl, 0, 0, sw, sh);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(tmp, 0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      return;
    }

    ctx.drawImage(imgEl, 0, 0);
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    if (effect === 'emboss') {
      ctx.putImageData(applyConvolution(imgData, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128), 0, 0);
      return;
    }

    if (effect === 'sharpen') {
      ctx.putImageData(applyConvolution(imgData, [0, -1, 0, -1, 5, -1, 0, -1, 0], 1, 0), 0, 0);
      return;
    }

    if (effect === 'edge' || effect === 'sketch') {
      const { width, height } = imgData;
      const out = new ImageData(width, height);
      const dst = out.data;
      const lumAt = (x: number, y: number) => {
        const sx = Math.min(width - 1, Math.max(0, x));
        const sy = Math.min(height - 1, Math.max(0, y));
        const i = (sy * width + sx) * 4;
        return 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      };
      for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
          const gx =
            -lumAt(x - 1, y - 1) - 2 * lumAt(x - 1, y) - lumAt(x - 1, y + 1) +
            lumAt(x + 1, y - 1) + 2 * lumAt(x + 1, y) + lumAt(x + 1, y + 1);
          const gy =
            -lumAt(x - 1, y - 1) - 2 * lumAt(x, y - 1) - lumAt(x + 1, y - 1) +
            lumAt(x - 1, y + 1) + 2 * lumAt(x, y + 1) + lumAt(x + 1, y + 1);
          const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy));
          const val = effect === 'sketch' ? 255 - mag : mag;
          const di = (y * width + x) * 4;
          dst[di] = val;
          dst[di + 1] = val;
          dst[di + 2] = val;
          dst[di + 3] = d[di + 3];
        }
      }
      ctx.putImageData(out, 0, 0);
      return;
    }

    if (effect === 'halftone') {
      const step = Math.max(5, Math.round(amount / 6));
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#181817';
      for (let y = 0; y < canvas.height; y += step) {
        for (let x = 0; x < canvas.width; x += step) {
          const i = (y * canvas.width + x) * 4;
          const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
          const r = ((1 - lum) * step) / 1.8;
          if (r > 0.5) {
            ctx.beginPath();
            ctx.arc(x + step / 2, y + step / 2, r, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      return;
    }

    const cA = hexRgb(colorA);
    const cB = hexRgb(colorB);
    const levels = Math.max(2, Math.round(amount / 10));
    const thresh = Math.round((amount / 100) * 255);
    const gammaVal = 0.4 + (amount / 100) * 1.8;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (effect === 'grayscale') {
        d[i] = d[i + 1] = d[i + 2] = lum;
      } else if (effect === 'sepia') {
        d[i] = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        d[i + 1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        d[i + 2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      } else if (effect === 'invert') {
        d[i] = 255 - r;
        d[i + 1] = 255 - g;
        d[i + 2] = 255 - b;
      } else if (effect === 'duotone') {
        const t = lum / 255;
        d[i] = cA.r + (cB.r - cA.r) * t;
        d[i + 1] = cA.g + (cB.g - cA.g) * t;
        d[i + 2] = cA.b + (cB.b - cA.b) * t;
      } else if (effect === 'colorize') {
        const t = lum / 255;
        d[i] = cB.r * t;
        d[i + 1] = cB.g * t;
        d[i + 2] = cB.b * t;
      } else if (effect === 'posterize') {
        const step = 255 / (levels - 1);
        d[i] = Math.round(r / step) * step;
        d[i + 1] = Math.round(g / step) * step;
        d[i + 2] = Math.round(b / step) * step;
      } else if (effect === 'threshold') {
        const v = lum >= thresh ? 255 : 0;
        d[i] = d[i + 1] = d[i + 2] = v;
      } else if (effect === 'gamma') {
        d[i] = 255 * Math.pow(r / 255, 1 / gammaVal);
        d[i + 1] = 255 * Math.pow(g / 255, 1 / gammaVal);
        d[i + 2] = 255 * Math.pow(b / 255, 1 / gammaVal);
      } else if (effect === 'solarize') {
        d[i] = r > thresh ? 255 - r : r;
        d[i + 1] = g > thresh ? 255 - g : g;
        d[i + 2] = b > thresh ? 255 - b : b;
      } else if (effect === 'grain') {
        const noise = (Math.random() - 0.5) * amount * 1.4;
        d[i] = Math.min(255, Math.max(0, r + noise));
        d[i + 1] = Math.min(255, Math.max(0, g + noise));
        d[i + 2] = Math.min(255, Math.max(0, b + noise));
      }
    }

    ctx.putImageData(imgData, 0, 0);

    if (effect === 'vignette') {
      const grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        canvas.width * 0.2,
        canvas.width / 2,
        canvas.height / 2,
        Math.max(canvas.width, canvas.height) * 0.72
      );
      grad.addColorStop(0, 'rgba(0,0,0,0)');
      grad.addColorStop(1, `rgba(0,0,0,${Math.min(0.95, amount / 100)})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
  }, [imgEl, effect, amount, colorA, colorB]);

  if (!imgEl || !file) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to apply Canvas filters & effects"
        hint="19 pixel-level filters including Duotone, Sobel Edges, Sketch, Halftone, Emboss & Grain"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 glass-recessed rounded-lg p-4 flex items-center justify-center min-h-[320px]">
        <canvas ref={canvasRef} className="max-h-[460px] max-w-full rounded object-contain" />
      </div>

      <div className="lg:col-span-4 space-y-4">
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <label className="block space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Effect
            </span>
            <select
              value={effect}
              onChange={(e) => setEffect(e.target.value as EffectPresetId)}
              className="glass-pill w-full rounded px-3 py-2 text-xs font-semibold bg-transparent"
            >
              {EFFECT_OPTIONS.map((o) => (
                <option key={o.id} value={o.id} className="bg-[var(--surface-plate)]">
                  {o.label}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <div className="flex justify-between font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <span>Intensity / Level</span>
              <span>{amount}</span>
            </div>
            <input
              type="range"
              min={5}
              max={100}
              value={amount}
              onChange={(e) => setAmount(Number(e.target.value))}
              className="w-full"
            />
          </label>

          {(effect === 'duotone' || effect === 'colorize') && (
            <div className="flex items-center gap-3 pt-1">
              {effect === 'duotone' && (
                <label className="flex items-center gap-2 text-xs">
                  <span>Shadow</span>
                  <input type="color" value={colorA} onChange={(e) => setColorA(e.target.value)} />
                </label>
              )}
              <label className="flex items-center gap-2 text-xs">
                <span>Tint</span>
                <input type="color" value={colorB} onChange={(e) => setColorB(e.target.value)} />
              </label>
            </div>
          )}

          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current) return;
              const blob = await canvasToBlob(canvasRef.current, 'image/png');
              downloadBlob(blob, `${effect}-${file.name.replace(/\.[^.]+$/, '')}.png`);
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
            className="w-full text-center text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Choose another image
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. INTERACTIVE BLUR & PIXELATE REDACT ---------------- */
export const ImageRegionRedactTool: React.FC<{
  defaultStyle?: 'blur' | 'pixelate';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultStyle = 'blur', initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [style, setStyle] = useState<'blur' | 'pixelate' | 'black'>(defaultStyle);
  const [boxes, setBoxes] = useState<
    { x: number; y: number; w: number; h: number; kind: 'blur' | 'pixelate' | 'black' }[]
  >([]);
  const [dragStart, setDragStart] = useState<{ x: number; y: number } | null>(null);
  const [dragCurr, setDragCurr] = useState<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    const img = await loadImageFromFile(f);
    setFile(f);
    setImgEl(img);
    setBoxes([]);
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
    c.width = imgEl.naturalWidth;
    c.height = imgEl.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(imgEl, 0, 0);

    for (const box of boxes) {
      const rx = Math.floor(box.x * c.width);
      const ry = Math.floor(box.y * c.height);
      const rw = Math.max(4, Math.floor(box.w * c.width));
      const rh = Math.max(4, Math.floor(box.h * c.height));

      if (box.kind === 'black') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(rx, ry, rw, rh);
      } else if (box.kind === 'blur') {
        ctx.save();
        ctx.beginPath();
        ctx.rect(rx, ry, rw, rh);
        ctx.clip();
        ctx.filter = 'blur(16px)';
        ctx.drawImage(imgEl, 0, 0);
        ctx.restore();
      } else {
        const block = Math.max(8, Math.round(Math.min(rw, rh) / 6));
        const tmp = document.createElement('canvas');
        tmp.width = Math.max(2, Math.floor(rw / block));
        tmp.height = Math.max(2, Math.floor(rh / block));
        tmp.getContext('2d')?.drawImage(imgEl, rx, ry, rw, rh, 0, 0, tmp.width, tmp.height);
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(tmp, rx, ry, rw, rh);
        ctx.restore();
      }
    }
  }, [imgEl, boxes]);

  const rel = (e: React.MouseEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)),
    };
  };

  if (!imgEl || !file) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to blur, pixelate, or blackout sensitive regions"
        hint="Click and drag over faces, license plates, or text before sharing"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1.5">
          {(
            [
              { id: 'blur', label: 'Blur' },
              { id: 'pixelate', label: 'Pixelate' },
              { id: 'black', label: 'Solid Black' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setStyle(m.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium ${
                style === m.id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={boxes.length === 0}
            onClick={() => setBoxes((p) => p.slice(0, -1))}
            className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-xs disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            Undo
          </button>
          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current) return;
              const blob = await canvasToBlob(canvasRef.current, 'image/png');
              downloadBlob(blob, `redacted-${file.name.replace(/\.[^.]+$/, '')}.png`);
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export PNG
          </button>
        </div>
      </div>

      <div className="glass-recessed rounded-lg p-4 flex justify-center">
        <div
          onMouseDown={(e) => {
            const p = rel(e);
            setDragStart(p);
            setDragCurr(p);
          }}
          onMouseMove={(e) => {
            if (dragStart) setDragCurr(rel(e));
          }}
          onMouseUp={() => {
            if (!dragStart || !dragCurr) return;
            const x = Math.min(dragStart.x, dragCurr.x);
            const y = Math.min(dragStart.y, dragCurr.y);
            const w = Math.abs(dragCurr.x - dragStart.x);
            const h = Math.abs(dragCurr.y - dragStart.y);
            setDragStart(null);
            setDragCurr(null);
            if (w > 0.01 && h > 0.01) {
              setBoxes((prev) => [...prev, { x, y, w, h, kind: style }]);
            }
          }}
          className="relative inline-block select-none cursor-crosshair"
        >
          <canvas ref={canvasRef} className="max-h-[480px] max-w-full rounded block" />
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

/* ---------------- 3. COLOR PALETTE EXTRACTOR & COLOR BLINDNESS SIMULATOR ---------------- */
export const ImageColorPaletteTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [colors, setColors] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);

  const extract = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    const img = await loadImageFromFile(f);
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, 64, 64);
    const data = ctx.getImageData(0, 0, 64, 64).data;

    const buckets = new Map<string, number>();
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue;
      const qr = Math.round(data[i] / 24) * 24;
      const qg = Math.round(data[i + 1] / 24) * 24;
      const qb = Math.round(data[i + 2] / 24) * 24;
      const hex = `#${[qr, qg, qb]
        .map((v) => Math.min(255, v).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()}`;
      buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
    }

    const sorted = Array.from(buckets.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([hex]) => hex);
    setColors(sorted);
    setPreview(URL.createObjectURL(f));
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void extract(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!file || !preview) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to extract its dominant color palette"
        hint="Samples pixels locally and generates copyable HEX swatches & CSS variables"
        onFiles={(fs) => void extract(fs[0])}
      />
    );
  }

  const cssVars = colors.map((c, i) => `--palette-${i + 1}: ${c};`).join('\n');

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
      <div className="md:col-span-5 glass-recessed rounded-lg p-3">
        <img src={preview} alt={file.name} className="w-full rounded object-contain max-h-72" />
      </div>

      <div className="md:col-span-7 space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {colors.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(hex);
                setCopied(hex);
                setTimeout(() => setCopied(null), 1200);
              }}
              className="glass-panel rounded-md p-2 text-left space-y-1.5 hover:border-[var(--accent)] transition"
            >
              <div className="h-12 w-full rounded" style={{ backgroundColor: hex }} />
              <div className="font-mono text-[11px] font-semibold">
                {copied === hex ? 'COPIED' : hex}
              </div>
            </button>
          ))}
        </div>

        <pre className="glass-recessed rounded-md p-3 font-mono text-[11px] overflow-x-auto">
          {cssVars}
        </pre>

        <button
          type="button"
          onClick={() => {
            setFile(null);
            setPreview(null);
            setColors([]);
          }}
          className="glass-pill rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)]"
        >
          Analyze another image
        </button>
      </div>
    </div>
  );
};

const CB_MATRICES: Record<string, number[]> = {
  protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
  deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
  tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
  achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
};

export const ColorBlindnessImageTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [cvd, setCvd] = useState<keyof typeof CB_MATRICES>('deuteranopia');
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const c = canvasRef.current;
    c.width = imgEl.naturalWidth;
    c.height = imgEl.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(imgEl, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const m = CB_MATRICES[cvd];
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      d[i] = r * m[0] + g * m[1] + b * m[2];
      d[i + 1] = r * m[3] + g * m[4] + b * m[5];
      d[i + 2] = r * m[6] + g * m[7] + b * m[8];
    }
    ctx.putImageData(img, 0, 0);
  }, [imgEl, cvd]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop a screenshot or chart to preview color vision deficiency"
        hint="Simulates Protanopia, Deuteranopia, Tritanopia, and Achromatopsia locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(CB_MATRICES).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setCvd(k)}
              className={`rounded px-3 py-1.5 text-xs font-medium capitalize ${
                cvd === k ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {k}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${cvd}-${file.name.replace(/\.[^.]+$/, '')}.png`);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export PNG
        </button>
      </div>
      <div className="glass-recessed rounded-lg p-4 flex justify-center">
        <canvas ref={canvasRef} className="max-h-[460px] max-w-full rounded" />
      </div>
    </div>
  );
};

/* ---------------- 4. BACKGROUND / WHITE / CHROMA-KEY / SIGNATURE EXTRACTOR ---------------- */
export const BackgroundRemoverTool: React.FC<{
  preset: 'solid' | 'white' | 'signature' | 'greenscreen';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ preset, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [tolerance, setTolerance] = useState(preset === 'signature' ? 55 : 42);
  const [keyColor, setKeyColor] = useState(preset === 'greenscreen' ? '#00b140' : '#ffffff');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    const img = await loadImageFromFile(f);
    setFile(f);
    setImgEl(img);
    if (preset === 'solid') {
      const c = document.createElement('canvas');
      c.width = 1;
      c.height = 1;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.drawImage(img, 0, 0, 1, 1);
        const p = ctx.getImageData(0, 0, 1, 1).data;
        setKeyColor(
          `#${[p[0], p[1], p[2]].map((v) => v.toString(16).padStart(2, '0')).join('')}`
        );
      }
    }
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
    c.width = imgEl.naturalWidth;
    c.height = imgEl.naturalHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(imgEl, 0, 0);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    const target = hexRgb(keyColor);
    const maxDist = tolerance * 2.55;

    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];

      if (preset === 'greenscreen') {
        const greenDominance = g - Math.max(r, b);
        if (greenDominance > 95 - tolerance) {
          d[i + 3] = 0;
        }
      } else if (preset === 'signature') {
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 255 - tolerance * 1.8) {
          d[i + 3] = 0;
        } else {
          d[i] = d[i + 1] = d[i + 2] = 18;
        }
      } else {
        const dist = Math.sqrt(
          (r - target.r) ** 2 + (g - target.g) ** 2 + (b - target.b) ** 2
        );
        if (dist < maxDist) {
          d[i + 3] = dist < maxDist * 0.7 ? 0 : Math.round(((dist - maxDist * 0.7) / (maxDist * 0.3)) * 255);
        }
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [imgEl, tolerance, keyColor, preset]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label={
          preset === 'signature'
            ? 'Drop a photo of a handwritten signature to lift as transparent PNG'
            : preset === 'greenscreen'
              ? 'Drop a green-screen photo to key out background'
              : 'Drop an image to remove solid/white background into transparent PNG'
        }
        hint="Outputs lossless transparent PNG · Runs 100% locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          {(preset === 'solid' || preset === 'white') && (
            <label className="inline-flex items-center gap-2 text-xs">
              <span>Key Color</span>
              <input type="color" value={keyColor} onChange={(e) => setKeyColor(e.target.value)} />
            </label>
          )}
          <label className="inline-flex items-center gap-2 text-xs">
            <span>Tolerance ({tolerance})</span>
            <input
              type="range"
              min={5}
              max={95}
              value={tolerance}
              onChange={(e) => setTolerance(Number(e.target.value))}
              className="w-36"
            />
          </label>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `transparent-${file.name.replace(/\.[^.]+$/, '')}.png`);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download Transparent PNG
        </button>
      </div>

      <div
        className="rounded-lg border border-[var(--border-plate)] p-4 flex justify-center"
        style={{
          backgroundImage:
            'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
          backgroundSize: '16px 16px',
          backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0',
        }}
      >
        <canvas ref={canvasRef} className="max-h-[460px] max-w-full rounded" />
      </div>
    </div>
  );
};

/* ---------------- 5. IMAGE TO ASCII ART ---------------- */
export const ImageToAsciiTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [cols, setCols] = useState(80);
  const [charset, setCharset] = useState<'classic' | 'blocks'>('classic');
  const [copied, setCopied] = useState(false);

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

  const ascii = React.useMemo(() => {
    if (!imgEl) return '';
    const rows = Math.max(8, Math.round((imgEl.naturalHeight / imgEl.naturalWidth) * cols * 0.48));
    const c = document.createElement('canvas');
    c.width = cols;
    c.height = rows;
    const ctx = c.getContext('2d');
    if (!ctx) return '';
    ctx.drawImage(imgEl, 0, 0, cols, rows);
    const d = ctx.getImageData(0, 0, cols, rows).data;
    const ramp = charset === 'blocks' ? ' ░▒▓█' : ' .:-=+*#%@';
    let out = '';
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
        const idx = Math.min(ramp.length - 1, Math.floor((1 - lum) * ramp.length));
        out += ramp[idx];
      }
      out += '\n';
    }
    return out;
  }, [imgEl, cols, charset]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to convert into ASCII or Unicode block art"
        hint="Runs locally on Canvas"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs">
            <span>Width ({cols} cols)</span>
            <input
              type="range"
              min={32}
              max={140}
              value={cols}
              onChange={(e) => setCols(Number(e.target.value))}
            />
          </label>
          <select
            value={charset}
            onChange={(e) => setCharset(e.target.value as 'classic' | 'blocks')}
            className="glass-pill rounded px-2.5 py-1.5 text-xs bg-transparent"
          >
            <option value="classic" className="bg-[var(--surface-plate)]">Classic ASCII</option>
            <option value="blocks" className="bg-[var(--surface-plate)]">Unicode Blocks</option>
          </select>
        </div>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(ascii);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy ASCII'}
        </button>
      </div>

      <pre className="glass-recessed rounded-md p-4 font-mono text-[9px] leading-[1.05] overflow-auto max-h-[460px]">
        {ascii}
      </pre>
    </div>
  );
};
