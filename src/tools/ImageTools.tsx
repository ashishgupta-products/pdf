import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { ToolFileDrop, canvasToBlob, downloadBlob, loadImageFromFile } from './toolUtils';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

interface ImageToolProps {
  mode: 'compress' | 'convert';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}

export const ImageProcessorTool: React.FC<ImageToolProps> = ({
  mode,
  initialPayload,
  onRecordFile,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [quality, setQuality] = useState(78);
  const [maxWidth, setMaxWidth] = useState(0);
  const [format, setFormat] = useState<'image/webp' | 'image/jpeg' | 'image/png'>(
    mode === 'compress' ? 'image/webp' : 'image/png'
  );
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const processFile = async (
    targetFile: File,
    q: number,
    fmt: 'image/webp' | 'image/jpeg' | 'image/png',
    maxW: number
  ) => {
    const img = await loadImageFromFile(targetFile);
    let w = img.naturalWidth;
    let h = img.naturalHeight;
    if (maxW > 0 && w > maxW) {
      h = Math.round((h * maxW) / w);
      w = maxW;
    }
    setDims({ w, h });
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, w, h);
    const blob = await canvasToBlob(canvas, fmt, q / 100);
    setResultBlob(blob);
    const nextUrl = URL.createObjectURL(blob);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return nextUrl;
    });
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      setFile(initialPayload.file);
      onRecordFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!file) return;
    void processFile(file, quality, format, maxWidth);
  }, [file, quality, format, maxWidth]);

  if (!file) {
    return (
      <ToolFileDrop
        accept="image/*"
        label={
          mode === 'compress'
            ? 'Drop an image to compress'
            : 'Drop an image to convert format'
        }
        hint="PNG, JPEG, WebP · Instant client-side Canvas processing"
        onFiles={(files) => {
          setFile(files[0]);
          onRecordFile(files[0]);
        }}
      />
    );
  }

  const savedPct =
    resultBlob && file.size > 0
      ? Math.round(((file.size - resultBlob.size) / file.size) * 100)
      : 0;
  const ext = format.split('/')[1];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <div className="lg:col-span-7 glass-recessed rounded-lg p-5 flex flex-col items-center justify-center min-h-[300px]">
        {previewUrl && (
          <img
            src={previewUrl}
            alt="Processed preview"
            className="max-h-[380px] rounded-2xl object-contain shadow-md"
          />
        )}
        {dims && (
          <div className="mt-3 text-xs text-[var(--text-muted)]">
            Output: {dims.w}×{dims.h}px · {ext.toUpperCase()}
          </div>
        )}
      </div>

      <div className="lg:col-span-5 space-y-4">
        <div className="glass-recessed rounded-lg p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded-2xl bg-white/55 dark:bg-white/6 p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Original</div>
              <div className="text-sm font-bold tabular-nums text-[var(--text-primary)]">
                {formatBytes(file.size)}
              </div>
            </div>
            <div className="rounded-2xl bg-white/55 dark:bg-white/6 p-3">
              <div className="text-[11px] text-[var(--text-muted)]">Output</div>
              <div className="text-sm font-bold tabular-nums text-emerald-600 dark:text-emerald-300">
                {resultBlob ? formatBytes(resultBlob.size) : '...'}
              </div>
            </div>
          </div>

          {resultBlob && (
            <div className="text-center text-xs font-semibold text-emerald-600 dark:text-emerald-300">
              {savedPct >= 0
                ? `${savedPct}% smaller than original`
                : `${Math.abs(savedPct)}% larger (lossless PNG encoding)`}
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Output Format
            </span>
            <select
              value={format}
              onChange={(e) =>
                setFormat(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')
              }
              className="glass-pill w-full rounded-2xl px-3.5 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            >
              <option value="image/webp" className="bg-white dark:bg-slate-900">
                WebP (Best compression)
              </option>
              <option value="image/jpeg" className="bg-white dark:bg-slate-900">
                JPEG (Universal photo)
              </option>
              <option value="image/png" className="bg-white dark:bg-slate-900">
                PNG (Lossless transparency)
              </option>
            </select>
          </label>

          {format !== 'image/png' && (
            <label className="block space-y-1">
              <div className="flex justify-between text-xs">
                <span className="font-semibold text-[var(--text-secondary)]">Quality</span>
                <span className="tabular-nums text-[var(--text-muted)]">{quality}%</span>
              </div>
              <input
                type="range"
                min={10}
                max={100}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="w-full accent-blue-500"
              />
            </label>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[var(--text-secondary)]">
              Max Width (px, 0 = original)
            </span>
            <input
              type="number"
              min={0}
              step={100}
              value={maxWidth}
              onChange={(e) => setMaxWidth(Math.max(0, Number(e.target.value)))}
              className="glass-pill w-full rounded-2xl px-3.5 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            />
          </label>

          <button
            type="button"
            disabled={!resultBlob}
            onClick={() => {
              if (!resultBlob) return;
              const base = file.name.replace(/\.[^.]+$/, '');
              downloadBlob(resultBlob, `${base}.${ext}`);
            }}
            className="w-full hw-primary inline-flex items-center justify-center gap-2 rounded-md py-2.5 px-4 text-xs font-semibold disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download {ext.toUpperCase()}
          </button>

          <button
            type="button"
            onClick={() => {
              setFile(null);
              setResultBlob(null);
            }}
            className="w-full text-center text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            Process another image
          </button>
        </div>
      </div>
    </div>
  );
};
