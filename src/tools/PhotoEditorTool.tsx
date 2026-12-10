import React, { useState, useEffect, useRef } from 'react';
import { RotateCw, FlipHorizontal, FlipVertical, Download, RotateCcw } from 'lucide-react';
import { ToolFileDrop, canvasToBlob, downloadBlob, loadImageFromFile } from './toolUtils';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

interface PhotoEditorProps {
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}

const DEFAULT_FILTERS = {
  brightness: 100,
  contrast: 100,
  saturate: 100,
  sepia: 0,
  grayscale: 0,
  blur: 0,
  rotate: 0,
  flipX: false,
  flipY: false,
};

export const PhotoEditorTool: React.FC<PhotoEditorProps> = ({
  initialPayload,
  onRecordFile,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [exportFormat, setExportFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>(
    'image/png'
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadFile = async (f: File) => {
    const img = await loadImageFromFile(f);
    setFile(f);
    setImgEl(img);
    setFilters(DEFAULT_FILTERS);
    onRecordFile(f);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const quarterTurns = ((filters.rotate % 360) + 360) % 360;
    const swap = quarterTurns === 90 || quarterTurns === 270;
    canvas.width = swap ? imgEl.naturalHeight : imgEl.naturalWidth;
    canvas.height = swap ? imgEl.naturalWidth : imgEl.naturalHeight;

    ctx.save();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.filter = `brightness(${filters.brightness}%) contrast(${filters.contrast}%) saturate(${filters.saturate}%) sepia(${filters.sepia}%) grayscale(${filters.grayscale}%) blur(${filters.blur}px)`;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((filters.rotate * Math.PI) / 180);
    ctx.scale(filters.flipX ? -1 : 1, filters.flipY ? -1 : 1);
    ctx.drawImage(imgEl, -imgEl.naturalWidth / 2, -imgEl.naturalHeight / 2);
    ctx.restore();
  }, [imgEl, filters]);

  const handleExport = async () => {
    if (!canvasRef.current || !file) return;
    const blob = await canvasToBlob(canvasRef.current, exportFormat, 0.92);
    const ext = exportFormat.split('/')[1];
    const base = file.name.replace(/\.[^.]+$/, '');
    downloadBlob(blob, `${base}-edited.${ext}`);
  };

  if (!imgEl || !file) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to edit"
        hint="Supports PNG, JPEG, WebP, GIF · Processed locally on HTML5 Canvas"
        onFiles={(files) => void loadFile(files[0])}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Canvas Preview */}
      <div className="lg:col-span-8 glass-recessed rounded-lg p-4 flex flex-col items-center justify-center min-h-[340px]">
        <canvas
          ref={canvasRef}
          className="max-h-[460px] max-w-full rounded-2xl shadow-lg object-contain"
        />
        <div className="mt-3 text-xs text-[var(--text-muted)]">
          {file.name} · {imgEl.naturalWidth}×{imgEl.naturalHeight}px · {formatBytes(file.size)}
        </div>
      </div>

      {/* Controls */}
      <div className="lg:col-span-4 space-y-4">
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
              Adjustments
            </span>
            <button
              type="button"
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline"
            >
              <RotateCcw className="h-3 w-3" />
              Reset
            </button>
          </div>

          {(
            [
              { key: 'brightness', label: 'Brightness', min: 20, max: 200, unit: '%' },
              { key: 'contrast', label: 'Contrast', min: 20, max: 200, unit: '%' },
              { key: 'saturate', label: 'Saturation', min: 0, max: 220, unit: '%' },
              { key: 'sepia', label: 'Warm Sepia', min: 0, max: 100, unit: '%' },
              { key: 'grayscale', label: 'Mono', min: 0, max: 100, unit: '%' },
              { key: 'blur', label: 'Blur', min: 0, max: 16, unit: 'px' },
            ] as const
          ).map((ctrl) => (
            <label key={ctrl.key} className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-medium text-[var(--text-secondary)]">{ctrl.label}</span>
                <span className="tabular-nums text-[var(--text-muted)]">
                  {filters[ctrl.key]}
                  {ctrl.unit}
                </span>
              </div>
              <input
                type="range"
                min={ctrl.min}
                max={ctrl.max}
                value={filters[ctrl.key]}
                onChange={(e) =>
                  setFilters((prev) => ({ ...prev, [ctrl.key]: Number(e.target.value) }))
                }
                className="w-full accent-blue-500"
              />
            </label>
          ))}
        </div>

        {/* Transform & Export */}
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, rotate: (p.rotate + 90) % 360 }))}
              className="glass-pill flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold"
            >
              <RotateCw className="h-3.5 w-3.5" />
              Rotate
            </button>
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, flipX: !p.flipX }))}
              className="glass-pill flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold"
            >
              <FlipHorizontal className="h-3.5 w-3.5" />
              Flip H
            </button>
            <button
              type="button"
              onClick={() => setFilters((p) => ({ ...p, flipY: !p.flipY }))}
              className="glass-pill flex items-center justify-center gap-1.5 rounded-2xl py-2 text-xs font-semibold"
            >
              <FlipVertical className="h-3.5 w-3.5" />
              Flip V
            </button>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={exportFormat}
              onChange={(e) =>
                setExportFormat(e.target.value as 'image/png' | 'image/jpeg' | 'image/webp')
              }
              className="glass-pill rounded-2xl px-3 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            >
              <option value="image/png" className="bg-white dark:bg-slate-900">PNG</option>
              <option value="image/jpeg" className="bg-white dark:bg-slate-900">JPEG</option>
              <option value="image/webp" className="bg-white dark:bg-slate-900">WebP</option>
            </select>
            <button
              type="button"
              onClick={() => void handleExport()}
              className="flex-1 hw-primary inline-flex items-center justify-center gap-2 rounded-md py-2.5 px-4 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Export image
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              setImgEl(null);
              setFile(null);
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
