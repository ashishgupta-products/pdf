import React, { useState, useEffect, useRef, useMemo } from 'react';
import JSZip from 'jszip';
import {
  Download,
  Camera,
  Film,
  Video,
  Mic,
  Monitor,
  Square,
  Pause,
  Play,
  RotateCw,
  VolumeX,
  Scissors,
  Trash2,
} from 'lucide-react';
import { ToolFileDrop, downloadBlob, canvasToBlob } from './toolUtils';
import { encodeGif89a } from './ImageStudioGenSuite';
import { encodeAudioBufferToWav } from './MediaAudioSuite';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- SHARED VIDEO HELPERS ---------------- */
function formatTimecode(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00.0';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  const t = Math.floor((sec % 1) * 10);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${t}`;
}

function formatTimer(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

interface SupportedVideoFormat {
  label: string;
  mimeType: string;
  ext: string;
}

function getSupportedVideoFormats(): SupportedVideoFormat[] {
  if (typeof MediaRecorder === 'undefined') return [];
  const candidates: SupportedVideoFormat[] = [
    { label: 'WebM (VP9 + Opus)', mimeType: 'video/webm;codecs=vp9,opus', ext: 'webm' },
    { label: 'WebM (VP8 + Opus)', mimeType: 'video/webm;codecs=vp8,opus', ext: 'webm' },
    { label: 'WebM (Auto)', mimeType: 'video/webm', ext: 'webm' },
    { label: 'MP4 (H.264 + AAC)', mimeType: 'video/mp4;codecs=avc1.42E01E,mp4a.40.2', ext: 'mp4' },
    { label: 'MP4 (Auto)', mimeType: 'video/mp4', ext: 'mp4' },
  ];
  return candidates.filter((c) => MediaRecorder.isTypeSupported(c.mimeType));
}

function getSupportedAudioFormats(): SupportedVideoFormat[] {
  if (typeof MediaRecorder === 'undefined') return [];
  const candidates: SupportedVideoFormat[] = [
    { label: 'WebM (Opus)', mimeType: 'audio/webm;codecs=opus', ext: 'webm' },
    { label: 'WebM (Auto)', mimeType: 'audio/webm', ext: 'webm' },
    { label: 'MP4 / M4A (AAC)', mimeType: 'audio/mp4', ext: 'm4a' },
    { label: 'Ogg (Opus)', mimeType: 'audio/ogg;codecs=opus', ext: 'ogg' },
  ];
  return candidates.filter((c) => MediaRecorder.isTypeSupported(c.mimeType));
}

function seekVideo(video: HTMLVideoElement, timeSec: number): Promise<void> {
  return new Promise((resolve, reject) => {
    const clamped = Math.max(0, Math.min(video.duration || 0, timeSec));
    if (Math.abs(video.currentTime - clamped) < 0.01 && video.readyState >= 2) {
      resolve();
      return;
    }
    const onSeeked = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error('Failed to seek video frame'));
    };
    const cleanup = () => {
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('error', onError);
    };
    video.addEventListener('seeked', onSeeked, { once: true });
    video.addEventListener('error', onError, { once: true });
    video.currentTime = clamped;
  });
}

function loadVideoMetadata(url: string): Promise<HTMLVideoElement> {
  return new Promise((resolve, reject) => {
    const v = document.createElement('video');
    v.preload = 'auto';
    v.muted = true;
    v.playsInline = true;
    v.onloadedmetadata = () => resolve(v);
    v.onerror = () => reject(new Error('Browser could not decode this video format.'));
    v.src = url;
  });
}

/* ---------------- 1. VIDEO METADATA INSPECTOR ---------------- */
export const VideoInspectorTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [meta, setMeta] = useState<{
    duration: number;
    width: number;
    height: number;
  } | null>(null);
  const [err, setErr] = useState('');

  const load = (f: File) => {
    onRecordFile(f);
    setFile(f);
    setErr('');
    setMeta(null);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
  };

  useEffect(() => {
    if (initialPayload?.file) load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => () => { if (videoUrl) URL.revokeObjectURL(videoUrl); }, [videoUrl]);

  const captureCurrentFrame = async () => {
    const v = videoRef.current;
    if (!v || !file || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    const blob = await canvasToBlob(c, 'image/png');
    downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-frame-${v.currentTime.toFixed(1)}s.png`);
  };

  const ratioLabel = useMemo(() => {
    if (!meta || !meta.width || !meta.height) return '—';
    const d = gcd(meta.width, meta.height);
    return `${meta.width / d}:${meta.height / d}`;
  }, [meta]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="video/*"
        label="Drop a video file to inspect metadata & preview frames"
        hint="MP4, WebM, MOV, OGG — inspected locally in browser"
        onFiles={(fs) => { if (fs[0]) load(fs[0]); }}
      />
      {err && <p className="font-mono text-xs text-rose-500">{err}</p>}
      {file && videoUrl && (
        <div className="space-y-4">
          <div className="glass-recessed rounded-lg p-3 space-y-3">
            <video
              ref={videoRef}
              controls
              src={videoUrl}
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                setMeta({
                  duration: v.duration,
                  width: v.videoWidth,
                  height: v.videoHeight,
                });
              }}
              onError={() => setErr('This browser cannot decode the video codec.')}
              className="w-full max-h-[420px] rounded bg-black"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[11px] text-[var(--text-muted)]">
                Scrub to any frame and capture it as PNG.
              </span>
              <button
                type="button"
                onClick={() => void captureCurrentFrame()}
                className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
              >
                <Camera className="h-3.5 w-3.5" /> Save Frame PNG
              </button>
            </div>
          </div>

          {meta && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
              {[
                ['Duration', `${meta.duration.toFixed(2)}s (${formatTimecode(meta.duration)})`],
                ['Resolution', `${meta.width} × ${meta.height}`],
                ['Aspect Ratio', ratioLabel],
                ['Orientation', meta.width > meta.height ? 'Landscape' : meta.height > meta.width ? 'Portrait' : 'Square'],
                ['File Size', formatBytes(file.size)],
                ['Avg Bitrate', meta.duration > 0 ? `${Math.round((file.size * 8) / meta.duration / 1000)} kbps` : '—'],
                ['MIME Type', file.type || 'video/*'],
                ['Pixels', `${((meta.width * meta.height) / 1_000_000).toFixed(2)} MP`],
              ].map(([k, v]) => (
                <div key={k} className="glass-recessed rounded-lg p-3">
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                  <div className="mt-0.5 font-bold break-all">{v}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. VIDEO FRAME EXTRACTOR ---------------- */
export const VideoFrameExtractorTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [intervalSec, setIntervalSec] = useState(1);
  const [format, setFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const [frames, setFrames] = useState<{ url: string; blob: Blob; time: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');

  const load = (f: File) => {
    onRecordFile(f);
    setFile(f);
    setFrames([]);
    setProgress('');
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
  };

  useEffect(() => {
    if (initialPayload?.file) load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const ext = format === 'image/png' ? 'png' : format === 'image/jpeg' ? 'jpg' : 'webp';

  const captureCurrent = async () => {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext('2d')?.drawImage(v, 0, 0);
    const blob = await canvasToBlob(c, format, 0.92);
    setFrames((prev) => [...prev, { url: URL.createObjectURL(blob), blob, time: v.currentTime }]);
  };

  const extractInterval = async () => {
    if (!videoUrl || duration <= 0) return;
    setBusy(true);
    setFrames([]);
    try {
      const v = await loadVideoMetadata(videoUrl);
      const step = Math.max(0.2, intervalSec);
      const times: number[] = [];
      for (let t = 0; t < duration && times.length < 60; t += step) times.push(t);
      const out: { url: string; blob: Blob; time: number }[] = [];
      const c = document.createElement('canvas');
      c.width = v.videoWidth;
      c.height = v.videoHeight;
      const ctx = c.getContext('2d')!;
      for (let i = 0; i < times.length; i++) {
        setProgress(`Extracting frame ${i + 1} / ${times.length}...`);
        await seekVideo(v, times[i]);
        ctx.drawImage(v, 0, 0);
        const blob = await canvasToBlob(c, format, 0.92);
        out.push({ url: URL.createObjectURL(blob), blob, time: times[i] });
      }
      setFrames(out);
      setProgress(`Extracted ${out.length} frames.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="video/*"
        label="Drop a video to capture frames"
        hint="Grab single frames or extract at regular intervals — PNG, JPG or WebP"
        onFiles={(fs) => { if (fs[0]) load(fs[0]); }}
      />

      {file && videoUrl && (
        <div className="space-y-4">
          <video
            ref={videoRef}
            controls
            src={videoUrl}
            onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
            className="w-full max-h-[380px] rounded-lg bg-black border border-[var(--border-plate)]"
          />

          <div className="glass-recessed rounded-lg p-3.5 flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => void captureCurrent()}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold"
            >
              <Camera className="h-3.5 w-3.5" /> Capture Current Frame
            </button>

            <div className="h-5 w-px bg-[var(--border-plate)] hidden sm:block" />

            <label className="flex items-center gap-1.5">
              <span>Every</span>
              <input
                type="number"
                min={0.2}
                max={60}
                step={0.5}
                value={intervalSec}
                onChange={(e) => setIntervalSec(Math.max(0.2, Number(e.target.value)))}
                className="glass-panel w-16 rounded px-2 py-1 font-mono"
              />
              <span>sec</span>
            </label>

            <select
              value={format}
              onChange={(e) => setFormat(e.target.value as typeof format)}
              className="glass-pill rounded-md px-2.5 py-1.5 font-semibold bg-transparent"
            >
              <option value="image/png" className="bg-white dark:bg-slate-900">PNG</option>
              <option value="image/jpeg" className="bg-white dark:bg-slate-900">JPEG</option>
              <option value="image/webp" className="bg-white dark:bg-slate-900">WebP</option>
            </select>

            <button
              type="button"
              disabled={busy}
              onClick={() => void extractInterval()}
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold"
            >
              <Film className="h-3.5 w-3.5" />
              {busy ? 'Extracting...' : 'Extract Interval (max 60)'}
            </button>
          </div>

          {progress && <p className="font-mono text-xs text-[var(--led-green)]">{progress}</p>}

          {frames.length > 0 && (
            <div className="glass-recessed rounded-lg p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-xs font-semibold">{frames.length} CAPTURED FRAMES</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFrames([])}
                    className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs"
                  >
                    <Trash2 className="h-3 w-3" /> Clear
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const zip = new JSZip();
                      frames.forEach((fr, i) =>
                        zip.file(`frame-${String(i + 1).padStart(3, '0')}-${fr.time.toFixed(2)}s.${ext}`, fr.blob)
                      );
                      downloadBlob(await zip.generateAsync({ type: 'blob' }), `${file.name.replace(/\.[^.]+$/, '')}-frames.zip`);
                    }}
                    className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
                  >
                    <Download className="h-3.5 w-3.5" /> Download ZIP
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
                {frames.map((fr, idx) => (
                  <div key={idx} className="glass-panel rounded p-1.5 space-y-1">
                    <img src={fr.url} alt={`Frame ${idx + 1}`} className="w-full rounded aspect-video object-cover bg-black" />
                    <div className="flex items-center justify-between px-1 font-mono text-[10px]">
                      <span>{formatTimecode(fr.time)}</span>
                      <button
                        type="button"
                        onClick={() => downloadBlob(fr.blob, `frame-${idx + 1}.${ext}`)}
                        className="text-[var(--accent)] hover:underline"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 3. VIDEO THUMBNAILS (CONTACT SHEET) ---------------- */
export const VideoThumbnailsTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [cols, setCols] = useState(4);
  const [rows, setRows] = useState(3);
  const [showTimestamps, setShowTimestamps] = useState(true);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);

  const load = (f: File) => {
    onRecordFile(f);
    setFile(f);
    setReady(false);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return URL.createObjectURL(f);
    });
  };

  useEffect(() => {
    if (initialPayload?.file) load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const generateGrid = async () => {
    if (!videoUrl || !file || !canvasRef.current) return;
    setBusy(true);
    try {
      const v = await loadVideoMetadata(videoUrl);
      const total = cols * rows;
      const tileW = 320;
      const tileH = Math.max(90, Math.round((v.videoHeight / Math.max(1, v.videoWidth)) * tileW));
      const pad = 12;
      const headerH = 44;

      const c = canvasRef.current;
      c.width = cols * tileW + (cols + 1) * pad;
      c.height = headerH + rows * tileH + (rows + 1) * pad;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#141413';
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.fillStyle = '#f2f0ea';
      ctx.font = '600 14px monospace';
      ctx.fillText(`${file.name} · ${v.videoWidth}×${v.videoHeight} · ${formatTimecode(v.duration)}`, pad, 28);

      for (let i = 0; i < total; i++) {
        const t = total === 1 ? 0 : ((i + 0.5) / total) * v.duration;
        await seekVideo(v, t);
        const col = i % cols;
        const row = Math.floor(i / cols);
        const x = pad + col * (tileW + pad);
        const y = headerH + pad + row * (tileH + pad);
        ctx.drawImage(v, x, y, tileW, tileH);

        if (showTimestamps) {
          const label = formatTimecode(t);
          ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
          ctx.fillRect(x + 6, y + tileH - 24, 64, 18);
          ctx.fillStyle = '#ffffff';
          ctx.font = '600 11px monospace';
          ctx.fillText(label, x + 11, y + tileH - 11);
        }
      }
      setReady(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="video/*"
        label="Drop a video to build a thumbnail contact sheet"
        hint="Renders an evenly spaced grid locally onto Canvas"
        onFiles={(fs) => { if (fs[0]) load(fs[0]); }}
      />
      {file && (
        <div className="space-y-4">
          <div className="glass-recessed rounded-lg p-3.5 flex flex-wrap items-center gap-3 text-xs">
            <label className="flex items-center gap-2">
              <span>Cols</span>
              <input type="number" min={2} max={6} value={cols} onChange={(e) => setCols(Math.max(2, Math.min(6, Number(e.target.value))))} className="glass-panel w-14 rounded px-2 py-1 font-mono" />
            </label>
            <label className="flex items-center gap-2">
              <span>Rows</span>
              <input type="number" min={1} max={6} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(6, Number(e.target.value))))} className="glass-panel w-14 rounded px-2 py-1 font-mono" />
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showTimestamps} onChange={(e) => setShowTimestamps(e.target.checked)} />
              <span>Timestamps</span>
            </label>
            <button type="button" disabled={busy} onClick={() => void generateGrid()} className="hw-primary rounded-md px-4 py-2 font-semibold">
              {busy ? 'Rendering...' : `Generate ${cols}×${rows} Sheet`}
            </button>
            {ready && (
              <button
                type="button"
                onClick={async () => {
                  if (!canvasRef.current) return;
                  const blob = await canvasToBlob(canvasRef.current, 'image/png');
                  downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}-thumbnails.png`);
                }}
                className="glass-pill ml-auto inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Download PNG
              </button>
            )}
          </div>

          <canvas ref={canvasRef} className={`w-full rounded-lg border border-[var(--border-plate)] ${ready ? 'block' : 'hidden'}`} />
        </div>
      )}
    </div>
  );
};

/* ---------------- 4. VIDEO TO GIF ---------------- */
export const VideoToGifTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(4);
  const [fps, setFps] = useState(8);
  const [widthPx, setWidthPx] = useState(360);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [gifUrl, setGifUrl] = useState('');
  const [gifSize, setGifSize] = useState(0);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setGifUrl('');
    setProgress('');
    const url = URL.createObjectURL(f);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    const v = await loadVideoMetadata(url);
    setDuration(v.duration);
    setStartSec(0);
    setEndSec(Number(Math.min(5, v.duration).toFixed(2)));
  };

  useEffect(() => {
    if (initialPayload?.file) void load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const convert = async () => {
    if (!videoUrl || !file) return;
    setBusy(true);
    setGifUrl('');
    try {
      const v = await loadVideoMetadata(videoUrl);
      const clipLen = Math.max(0.2, Math.min(15, endSec - startSec));
      const frameCount = Math.min(120, Math.max(2, Math.round(clipLen * fps)));
      const w = Math.min(widthPx, v.videoWidth || widthPx);
      const h = Math.max(2, Math.round(((v.videoHeight || 240) / Math.max(1, v.videoWidth || 320)) * w));

      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      const frames: ImageData[] = [];

      for (let i = 0; i < frameCount; i++) {
        const t = startSec + (i / frameCount) * clipLen;
        setProgress(`Sampling frame ${i + 1} / ${frameCount}...`);
        await seekVideo(v, t);
        ctx.drawImage(v, 0, 0, w, h);
        frames.push(ctx.getImageData(0, 0, w, h));
      }

      setProgress('Encoding GIF89a...');
      const delayCs = Math.max(2, Math.round(100 / fps));
      const blob = encodeGif89a(frames, delayCs);
      setGifUrl(URL.createObjectURL(blob));
      setGifSize(blob.size);
      setProgress(`Encoded ${frames.length} frames (${formatBytes(blob.size)})`);
      downloadBlob(blob, `${file.name.replace(/\.[^.]+$/, '')}.gif`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="video/*"
        label="Drop a video clip to convert to animated GIF"
        hint="Pure-JS GIF89a encoding directly in browser memory"
        onFiles={(fs) => { if (fs[0]) void load(fs[0]); }}
      />
      {file && duration > 0 && (
        <div className="space-y-4">
          <video controls src={videoUrl} className="w-full max-h-[320px] rounded-lg bg-black border border-[var(--border-plate)]" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <label className="glass-recessed rounded-lg p-3 space-y-1">
              <div className="flex justify-between"><span>Start</span><span className="font-mono">{startSec.toFixed(1)}s</span></div>
              <input type="range" min={0} max={duration} step={0.1} value={startSec} onChange={(e) => setStartSec(Math.min(endSec - 0.2, Number(e.target.value)))} className="w-full" />
            </label>
            <label className="glass-recessed rounded-lg p-3 space-y-1">
              <div className="flex justify-between"><span>End</span><span className="font-mono">{endSec.toFixed(1)}s</span></div>
              <input type="range" min={0} max={duration} step={0.1} value={endSec} onChange={(e) => setEndSec(Math.max(startSec + 0.2, Number(e.target.value)))} className="w-full" />
            </label>
            <label className="glass-recessed rounded-lg p-3 space-y-1">
              <div className="flex justify-between"><span>FPS</span><span className="font-mono">{fps} fps</span></div>
              <input type="range" min={4} max={15} step={1} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="w-full" />
            </label>
            <label className="glass-recessed rounded-lg p-3 space-y-1">
              <span>Output Width</span>
              <select value={widthPx} onChange={(e) => setWidthPx(Number(e.target.value))} className="glass-pill w-full rounded px-2 py-1 font-mono bg-transparent">
                {[240, 320, 360, 480, 640].map((w) => (
                  <option key={w} value={w} className="bg-white dark:bg-slate-900">{w}px</option>
                ))}
              </select>
            </label>
          </div>
          <button type="button" disabled={busy} onClick={() => void convert()} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
            <Film className="h-3.5 w-3.5" /> {busy ? progress || 'Encoding...' : 'Convert to GIF'}
          </button>
          {progress && !busy && <p className="font-mono text-xs text-[var(--led-green)]">{progress} · {formatBytes(gifSize)}</p>}
          {gifUrl && <img src={gifUrl} alt="Animated GIF preview" className="max-h-72 rounded-lg border border-[var(--border-plate)]" />}
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. VIDEO PROCESSOR SUITE (TRIM, CROP, COMPRESS, RESIZE, MUTE, ROTATE, SPEED, CONVERT) ---------------- */
export type VideoProcessorMode =
  | 'trim'
  | 'crop'
  | 'compress'
  | 'resize'
  | 'mute'
  | 'rotate'
  | 'speed'
  | 'convert';

export const VideoProcessorTool: React.FC<{
  mode: VideoProcessorMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const previewCanvasRef = useRef<HTMLCanvasElement>(null);
  const cancelRef = useRef(false);
  const supportedFormats = useMemo(() => getSupportedVideoFormats(), []);

  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState('');
  const [srcDims, setSrcDims] = useState({ w: 1280, h: 720, duration: 0 });

  // Trim
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);

  // Crop
  const [aspectPreset, setAspectPreset] = useState<'1:1' | '9:16' | '4:5' | '16:9'>('1:1');
  const [cropAlign, setCropAlign] = useState(50);

  // Resize / Compress
  const [targetW, setTargetW] = useState(1280);
  const [targetH, setTargetH] = useState(720);
  const [lockAspect, setLockAspect] = useState(true);
  const [bitrateKbps, setBitrateKbps] = useState(mode === 'compress' ? 1200 : 2500);

  // Rotate / Flip
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(90);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);

  // Speed
  const [speed, setSpeed] = useState(1.5);

  // Format
  const [formatIdx, setFormatIdx] = useState(0);

  // Output / State
  const [busy, setBusy] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [outUrl, setOutUrl] = useState('');
  const [outSize, setOutSize] = useState(0);
  const [err, setErr] = useState('');

  const computeOutputGeometry = (srcW: number, srcH: number) => {
    if (mode === 'crop') {
      const [rw, rh] = aspectPreset.split(':').map(Number);
      const targetRatio = rw / rh;
      const srcRatio = srcW / Math.max(1, srcH);
      let sw = srcW;
      let sh = srcH;
      if (srcRatio > targetRatio) {
        sw = Math.round(srcH * targetRatio);
      } else {
        sh = Math.round(srcW / targetRatio);
      }
      const sx = Math.round(((srcW - sw) * cropAlign) / 100);
      const sy = Math.round(((srcH - sh) * cropAlign) / 100);
      return { sx, sy, sw, sh, outW: sw, outH: sh };
    }
    if (mode === 'resize' || mode === 'compress') {
      return { sx: 0, sy: 0, sw: srcW, sh: srcH, outW: Math.max(16, targetW), outH: Math.max(16, targetH) };
    }
    if (mode === 'rotate' && (rotation === 90 || rotation === 270)) {
      return { sx: 0, sy: 0, sw: srcW, sh: srcH, outW: srcH, outH: srcW };
    }
    return { sx: 0, sy: 0, sw: srcW, sh: srcH, outW: srcW, outH: srcH };
  };

  const drawTransformedFrame = (
    ctx: CanvasRenderingContext2D,
    v: HTMLVideoElement,
    geom: ReturnType<typeof computeOutputGeometry>
  ) => {
    ctx.save();
    ctx.clearRect(0, 0, geom.outW, geom.outH);
    if (mode === 'rotate') {
      ctx.translate(geom.outW / 2, geom.outH / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
      const drawW = rotation === 90 || rotation === 270 ? geom.outH : geom.outW;
      const drawH = rotation === 90 || rotation === 270 ? geom.outW : geom.outH;
      ctx.drawImage(v, -drawW / 2, -drawH / 2, drawW, drawH);
    } else {
      ctx.drawImage(v, geom.sx, geom.sy, geom.sw, geom.sh, 0, 0, geom.outW, geom.outH);
    }
    ctx.restore();
  };

  const renderStaticPreview = async (url: string, dims: { w: number; h: number; duration: number }) => {
    if (!previewCanvasRef.current) return;
    try {
      const v = await loadVideoMetadata(url);
      await seekVideo(v, Math.min(dims.duration * 0.2, 1));
      const geom = computeOutputGeometry(dims.w, dims.h);
      const c = previewCanvasRef.current;
      c.width = geom.outW;
      c.height = geom.outH;
      const ctx = c.getContext('2d');
      if (ctx) drawTransformedFrame(ctx, v, geom);
    } catch {
      // ignore preview error
    }
  };

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setErr('');
    setOutUrl('');
    setOutSize(0);
    setProgressPct(0);
    const url = URL.createObjectURL(f);
    setVideoUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return url;
    });
    try {
      const v = await loadVideoMetadata(url);
      const dims = { w: v.videoWidth || 1280, h: v.videoHeight || 720, duration: v.duration || 0 };
      setSrcDims(dims);
      setStartSec(0);
      setEndSec(Number(dims.duration.toFixed(2)));
      if (mode === 'compress') {
        const scale = Math.min(1, 720 / Math.max(1, dims.h));
        setTargetW(Math.round((dims.w * scale) / 2) * 2);
        setTargetH(Math.round((dims.h * scale) / 2) * 2);
      } else {
        setTargetW(dims.w);
        setTargetH(dims.h);
      }
      void renderStaticPreview(url, dims);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load video.');
    }
  };

  useEffect(() => {
    if (initialPayload?.file) void load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (videoUrl && !busy && srcDims.w > 0) {
      void renderStaticPreview(videoUrl, srcDims);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aspectPreset, cropAlign, targetW, targetH, rotation, flipH, flipV]);

  const startProcessing = async () => {
    if (!videoUrl || !file || supportedFormats.length === 0) return;
    cancelRef.current = false;
    setBusy(true);
    setErr('');
    setOutUrl('');
    setProgressPct(0);

    const fmt = supportedFormats[formatIdx] ?? supportedFormats[0];
    const geom = computeOutputGeometry(srcDims.w, srcDims.h);
    const canvas = previewCanvasRef.current ?? document.createElement('canvas');
    canvas.width = geom.outW;
    canvas.height = geom.outH;
    const ctx = canvas.getContext('2d')!;

    const v = document.createElement('video');
    v.src = videoUrl;
    v.playsInline = true;
    v.crossOrigin = 'anonymous';
    await new Promise<void>((res, rej) => {
      v.onloadedmetadata = () => res();
      v.onerror = () => rej(new Error('Failed to load video for processing.'));
    });

    const clipStart = mode === 'trim' ? startSec : 0;
    const clipEnd = mode === 'trim' ? endSec : v.duration;
    const rate = mode === 'speed' ? speed : 1;
    v.playbackRate = rate;
    if ('preservesPitch' in v) {
      (v as HTMLVideoElement & { preservesPitch: boolean }).preservesPitch = true;
    }

    let audioCtx: AudioContext | null = null;
    const stream = canvas.captureStream(30);

    if (mode !== 'mute') {
      try {
        audioCtx = new AudioContext();
        const srcNode = audioCtx.createMediaElementSource(v);
        const dest = audioCtx.createMediaStreamDestination();
        srcNode.connect(dest);
        dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
      } catch {
        v.muted = true;
      }
    } else {
      v.muted = true;
    }

    const chunks: Blob[] = [];
    const recorder = new MediaRecorder(stream, {
      mimeType: fmt.mimeType,
      videoBitsPerSecond: bitrateKbps * 1000,
    });

    const donePromise = new Promise<Blob>((resolve) => {
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      recorder.onstop = () => {
        resolve(new Blob(chunks, { type: fmt.mimeType }));
      };
    });

    await seekVideo(v, clipStart);
    recorder.start(250);
    await v.play();

    let rafId = 0;
    const tick = () => {
      if (cancelRef.current || v.ended || v.currentTime >= clipEnd) {
        cancelAnimationFrame(rafId);
        v.pause();
        if (recorder.state !== 'inactive') recorder.stop();
        return;
      }
      drawTransformedFrame(ctx, v, geom);
      const pct = Math.min(99, Math.round(((v.currentTime - clipStart) / Math.max(0.1, clipEnd - clipStart)) * 100));
      setProgressPct(pct);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    const outBlob = await donePromise;
    cancelAnimationFrame(rafId);
    stream.getTracks().forEach((t) => t.stop());
    if (audioCtx) void audioCtx.close();

    if (!cancelRef.current) {
      setProgressPct(100);
      setOutUrl(URL.createObjectURL(outBlob));
      setOutSize(outBlob.size);
      downloadBlob(outBlob, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.${fmt.ext}`);
    }
    setBusy(false);
  };

  const applyWidth = (w: number) => {
    const cleanW = Math.max(64, Math.round(w / 2) * 2);
    setTargetW(cleanW);
    if (lockAspect && srcDims.w > 0) {
      setTargetH(Math.max(64, Math.round(((cleanW * srcDims.h) / srcDims.w) / 2) * 2));
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="video/*"
        label="Drop a video file to process locally"
        hint="Re-encoded in real time in your browser using Canvas + MediaRecorder"
        onFiles={(fs) => { if (fs[0]) void load(fs[0]); }}
      />

      {err && <p className="font-mono text-xs text-rose-500">{err}</p>}
      {supportedFormats.length === 0 && (
        <p className="font-mono text-xs text-amber-500">
          MediaRecorder video encoding is not supported in this browser.
        </p>
      )}

      {file && srcDims.duration > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {mode === 'trim' && (
              <>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Start</span><span className="font-mono">{startSec.toFixed(1)}s</span></div>
                  <input type="range" min={0} max={srcDims.duration} step={0.1} value={startSec} onChange={(e) => setStartSec(Math.min(endSec - 0.2, Number(e.target.value)))} className="w-full" />
                </label>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>End</span><span className="font-mono">{endSec.toFixed(1)}s</span></div>
                  <input type="range" min={0} max={srcDims.duration} step={0.1} value={endSec} onChange={(e) => setEndSec(Math.max(startSec + 0.2, Number(e.target.value)))} className="w-full" />
                </label>
              </>
            )}

            {mode === 'crop' && (
              <>
                <div className="glass-recessed rounded-lg p-3 space-y-1.5">
                  <span>Aspect Ratio</span>
                  <div className="flex flex-wrap gap-1.5">
                    {(['1:1', '9:16', '4:5', '16:9'] as const).map((r) => (
                      <button key={r} type="button" onClick={() => setAspectPreset(r)} className={`rounded px-2.5 py-1 font-mono font-semibold ${aspectPreset === r ? 'hw-primary' : 'glass-pill'}`}>
                        {r}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Crop Position</span><span className="font-mono">{cropAlign}%</span></div>
                  <input type="range" min={0} max={100} value={cropAlign} onChange={(e) => setCropAlign(Number(e.target.value))} className="w-full" />
                </label>
              </>
            )}

            {(mode === 'resize' || mode === 'compress') && (
              <>
                <div className="glass-recessed rounded-lg p-3 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span>Width × Height</span>
                    <label className="inline-flex items-center gap-1 cursor-pointer">
                      <input type="checkbox" checked={lockAspect} onChange={(e) => setLockAspect(e.target.checked)} />
                      <span className="text-[11px]">Lock</span>
                    </label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="number" value={targetW} onChange={(e) => applyWidth(Number(e.target.value))} className="glass-panel w-20 rounded px-2 py-1 font-mono" />
                    <span>×</span>
                    <input type="number" value={targetH} onChange={(e) => setTargetH(Math.max(64, Number(e.target.value)))} className="glass-panel w-20 rounded px-2 py-1 font-mono" />
                  </div>
                </div>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Target Video Bitrate</span><span className="font-mono">{bitrateKbps} kbps</span></div>
                  <input type="range" min={300} max={5000} step={100} value={bitrateKbps} onChange={(e) => setBitrateKbps(Number(e.target.value))} className="w-full" />
                </label>
              </>
            )}

            {mode === 'rotate' && (
              <>
                <div className="glass-recessed rounded-lg p-3 space-y-1.5">
                  <span>Rotation</span>
                  <div className="flex gap-1.5">
                    {([0, 90, 180, 270] as const).map((deg) => (
                      <button key={deg} type="button" onClick={() => setRotation(deg)} className={`rounded px-2.5 py-1 font-mono font-semibold ${rotation === deg ? 'hw-primary' : 'glass-pill'}`}>
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>
                <div className="glass-recessed rounded-lg p-3 flex items-center gap-4">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={flipH} onChange={(e) => setFlipH(e.target.checked)} />
                    <span>Mirror Horizontal</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" checked={flipV} onChange={(e) => setFlipV(e.target.checked)} />
                    <span>Flip Vertical</span>
                  </label>
                </div>
              </>
            )}

            {mode === 'speed' && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>Playback Speed (Pitch Kept)</span><span className="font-mono">{speed}×</span></div>
                <input type="range" min={0.5} max={3} step={0.25} value={speed} onChange={(e) => setSpeed(Number(e.target.value))} className="w-full" />
              </label>
            )}

            <div className="glass-recessed rounded-lg p-3 space-y-1.5">
              <span>Output Format</span>
              <select value={formatIdx} onChange={(e) => setFormatIdx(Number(e.target.value))} className="glass-pill w-full rounded px-2.5 py-1.5 font-semibold bg-transparent">
                {supportedFormats.map((f, idx) => (
                  <option key={f.mimeType} value={idx} className="bg-white dark:bg-slate-900">{f.label}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="glass-recessed rounded-lg p-3 flex justify-center">
            <canvas ref={previewCanvasRef} className="max-h-[340px] max-w-full rounded bg-black" />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!busy ? (
              <button
                type="button"
                disabled={supportedFormats.length === 0}
                onClick={() => void startProcessing()}
                className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
              >
                {mode === 'mute' ? <VolumeX className="h-3.5 w-3.5" /> : mode === 'rotate' ? <RotateCw className="h-3.5 w-3.5" /> : <Scissors className="h-3.5 w-3.5" />}
                <span>Process & Save Video</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => { cancelRef.current = true; }}
                className="glass-pill inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-rose-500"
              >
                <Square className="h-3.5 w-3.5" /> Cancel ({progressPct}%)
              </button>
            )}
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              Original: {srcDims.w}×{srcDims.h} · {formatTimecode(srcDims.duration)} · {formatBytes(file.size)}
            </span>
          </div>

          {outUrl && (
            <div className="glass-recessed rounded-lg p-3.5 space-y-2">
              <div className="font-mono text-xs text-[var(--led-green)] font-semibold">
                Exported {formatBytes(outSize)} ({Math.round((outSize / file.size) * 100)}% of original)
              </div>
              <video controls src={outUrl} className="w-full max-h-[340px] rounded bg-black" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. RECORDERS: SCREEN, WEBCAM & VOICE ---------------- */
export const ScreenWebcamRecorderTool: React.FC<{
  mode: 'screen' | 'webcam';
}> = ({ mode }) => {
  const previewRef = useRef<HTMLVideoElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamsRef = useRef<MediaStream[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const supportedFormats = useMemo(() => getSupportedVideoFormats(), []);
  const [formatIdx, setFormatIdx] = useState(0);
  const [includeMic, setIncludeMic] = useState(mode === 'webcam');
  const [includeSystemAudio, setIncludeSystemAudio] = useState(true);
  const [mirror, setMirror] = useState(mode === 'webcam');

  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [outUrl, setOutUrl] = useState('');
  const [outExt, setOutExt] = useState('webm');
  const [outSize, setOutSize] = useState(0);
  const [err, setErr] = useState('');

  const cleanupStreams = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    if (previewRef.current) previewRef.current.srcObject = null;
  };

  useEffect(() => () => cleanupStreams(), []);

  const start = async () => {
    setErr('');
    setOutUrl('');
    setElapsed(0);
    setPaused(false);
    try {
      const primary =
        mode === 'screen'
          ? await navigator.mediaDevices.getDisplayMedia({
              video: true,
              audio: includeSystemAudio,
            })
          : await navigator.mediaDevices.getUserMedia({
              video: { width: { ideal: 1280 }, height: { ideal: 720 } },
              audio: includeMic,
            });
      streamsRef.current.push(primary);

      const tracks: MediaStreamTrack[] = [...primary.getVideoTracks()];
      const audioSources: MediaStream[] = [];
      if (primary.getAudioTracks().length > 0) audioSources.push(primary);

      if (mode === 'screen' && includeMic) {
        try {
          const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsRef.current.push(mic);
          audioSources.push(mic);
        } catch {
          // continue without mic if denied
        }
      }

      if (audioSources.length === 1) {
        tracks.push(...audioSources[0].getAudioTracks());
      } else if (audioSources.length > 1) {
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const dest = ctx.createMediaStreamDestination();
        audioSources.forEach((s) => ctx.createMediaStreamSource(s).connect(dest));
        tracks.push(...dest.stream.getAudioTracks());
      }

      const combined = new MediaStream(tracks);
      if (previewRef.current) {
        previewRef.current.srcObject = combined;
      }

      const fmt = supportedFormats[formatIdx] ?? supportedFormats[0];
      const rec = new MediaRecorder(combined, fmt ? { mimeType: fmt.mimeType } : undefined);
      recorderRef.current = rec;
      const chunks: Blob[] = [];

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };
      rec.onstop = () => {
        const mime = fmt?.mimeType || 'video/webm';
        const ext = fmt?.ext || 'webm';
        const blob = new Blob(chunks, { type: mime });
        setOutUrl(URL.createObjectURL(blob));
        setOutExt(ext);
        setOutSize(blob.size);
        setRecording(false);
        setPaused(false);
        cleanupStreams();
      };

      primary.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (rec.state !== 'inactive') rec.stop();
      });

      rec.start(250);
      setRecording(true);
      timerRef.current = setInterval(() => {
        setElapsed((s) => s + 1);
      }, 1000);
    } catch {
      cleanupStreams();
      setErr(
        mode === 'screen'
          ? 'Screen sharing was cancelled or permission was denied.'
          : 'Camera / microphone access was denied or unavailable.'
      );
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
    } else if (rec.state === 'paused') {
      rec.resume();
      setPaused(false);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    }
  };

  const stop = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-lg p-4 flex flex-wrap items-center gap-3 text-xs">
        {!recording ? (
          <>
            {mode === 'screen' && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={includeSystemAudio} onChange={(e) => setIncludeSystemAudio(e.target.checked)} />
                <span>System / Tab Audio</span>
              </label>
            )}
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={includeMic} onChange={(e) => setIncludeMic(e.target.checked)} />
              <span>Microphone</span>
            </label>
            {mode === 'webcam' && (
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} />
                <span>Mirror Preview</span>
              </label>
            )}
            {supportedFormats.length > 0 && (
              <select value={formatIdx} onChange={(e) => setFormatIdx(Number(e.target.value))} className="glass-pill rounded px-2.5 py-1.5 font-semibold bg-transparent">
                {supportedFormats.map((f, idx) => (
                  <option key={f.mimeType} value={idx} className="bg-white dark:bg-slate-900">{f.label}</option>
                ))}
              </select>
            )}
            <button type="button" onClick={() => void start()} className="hw-primary ml-auto inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
              {mode === 'screen' ? <Monitor className="h-3.5 w-3.5" /> : <Video className="h-3.5 w-3.5" />}
              <span>{mode === 'screen' ? 'Start Screen Capture' : 'Start Webcam Recording'}</span>
            </button>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-2 font-mono font-bold text-rose-500">
              <span className={`h-2 w-2 rounded-full bg-rose-500 ${paused ? '' : 'animate-pulse'}`} />
              {paused ? 'PAUSED' : 'REC'} {formatTimer(elapsed)}
            </span>
            <button type="button" onClick={togglePause} className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold">
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
            <button type="button" onClick={stop} className="hw-primary ml-auto inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
              <Square className="h-3.5 w-3.5" /> Stop & Save
            </button>
          </>
        )}
      </div>

      {err && <p className="font-mono text-xs text-rose-500">{err}</p>}

      <video
        ref={previewRef}
        autoPlay
        muted
        playsInline
        className={`w-full max-h-[380px] rounded-lg bg-black border border-[var(--border-plate)] ${recording ? 'block' : 'hidden'} ${mirror ? '-scale-x-100' : ''}`}
      />

      {outUrl && (
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--led-green)]">
              Recording ready · {formatTimer(elapsed)} · {formatBytes(outSize)}
            </span>
            <a
              href={outUrl}
              download={`${mode}-recording.${outExt}`}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" /> Download .{outExt.toUpperCase()}
            </a>
          </div>
          <video controls src={outUrl} className="w-full max-h-[380px] rounded bg-black" />
        </div>
      )}
    </div>
  );
};

export const VoiceRecorderTool: React.FC = () => {
  const meterRef = useRef<HTMLCanvasElement>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const audioFormats = useMemo(() => getSupportedAudioFormats(), []);
  const [exportWav, setExportWav] = useState(true);
  const [recording, setRecording] = useState(false);
  const [paused, setPaused] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [outUrl, setOutUrl] = useState('');
  const [outExt, setOutExt] = useState('wav');
  const [outSize, setOutSize] = useState(0);
  const [err, setErr] = useState('');

  const cleanup = () => {
    cancelAnimationFrame(rafRef.current);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
  };

  useEffect(() => () => cleanup(), []);

  const start = async () => {
    setErr('');
    setOutUrl('');
    setElapsed(0);
    setPaused(false);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(analyser);

      const drawMeter = () => {
        const c = meterRef.current;
        if (c) {
          c.width = 720;
          c.height = 100;
          const g = c.getContext('2d')!;
          g.fillStyle = '#181817';
          g.fillRect(0, 0, c.width, c.height);
          const data = new Uint8Array(analyser.frequencyBinCount);
          analyser.getByteTimeDomainData(data);
          g.strokeStyle = '#eb5219';
          g.lineWidth = 2;
          g.beginPath();
          for (let i = 0; i < data.length; i++) {
            const x = (i / (data.length - 1)) * c.width;
            const y = (data[i] / 255) * c.height;
            if (i === 0) g.moveTo(x, y);
            else g.lineTo(x, y);
          }
          g.stroke();
        }
        rafRef.current = requestAnimationFrame(drawMeter);
      };
      rafRef.current = requestAnimationFrame(drawMeter);

      const fmt = audioFormats[0];
      const rec = new MediaRecorder(stream, fmt ? { mimeType: fmt.mimeType } : undefined);
      recorderRef.current = rec;
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
      rec.onstop = async () => {
        const rawMime = fmt?.mimeType || 'audio/webm';
        const rawExt = fmt?.ext || 'webm';
        const rawBlob = new Blob(chunks, { type: rawMime });
        cleanup();

        let finalBlob = rawBlob;
        let finalExt = rawExt;
        if (exportWav) {
          try {
            const decodeCtx = new AudioContext();
            const buf = await decodeCtx.decodeAudioData(await rawBlob.arrayBuffer());
            void decodeCtx.close();
            finalBlob = encodeAudioBufferToWav(buf, 16);
            finalExt = 'wav';
          } catch {
            // fallback to native container if WAV decode fails
          }
        }
        setOutUrl(URL.createObjectURL(finalBlob));
        setOutExt(finalExt);
        setOutSize(finalBlob.size);
        setRecording(false);
        setPaused(false);
      };

      rec.start(250);
      setRecording(true);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    } catch {
      cleanup();
      setErr('Microphone access denied or no microphone detected.');
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (rec.state === 'recording') {
      rec.pause();
      setPaused(true);
      if (timerRef.current) clearInterval(timerRef.current);
    } else if (rec.state === 'paused') {
      rec.resume();
      setPaused(false);
      timerRef.current = setInterval(() => setElapsed((s) => s + 1), 1000);
    }
  };

  const stop = () => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  };

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-lg p-4 flex flex-wrap items-center gap-3 text-xs">
        {!recording ? (
          <>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={exportWav} onChange={(e) => setExportWav(e.target.checked)} />
              <span>Convert to 16-bit WAV on stop</span>
            </label>
            <button type="button" onClick={() => void start()} className="hw-primary ml-auto inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
              <Mic className="h-3.5 w-3.5" /> Start Recording
            </button>
          </>
        ) : (
          <>
            <span className="inline-flex items-center gap-2 font-mono font-bold text-rose-500">
              <span className={`h-2 w-2 rounded-full bg-rose-500 ${paused ? '' : 'animate-pulse'}`} />
              {paused ? 'PAUSED' : 'REC'} {formatTimer(elapsed)}
            </span>
            <button type="button" onClick={togglePause} className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 font-semibold">
              {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
            <button type="button" onClick={stop} className="hw-primary ml-auto inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
              <Square className="h-3.5 w-3.5" /> Stop & Save
            </button>
          </>
        )}
      </div>

      {err && <p className="font-mono text-xs text-rose-500">{err}</p>}

      {recording && <canvas ref={meterRef} className="w-full rounded-lg border border-[var(--border-plate)] bg-[#181817]" />}

      {outUrl && (
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-semibold text-[var(--led-green)]">
              Voice clip ready · {formatTimer(elapsed)} · {formatBytes(outSize)}
            </span>
            <a
              href={outUrl}
              download={`voice-recording.${outExt}`}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" /> Download .{outExt.toUpperCase()}
            </a>
          </div>
          <audio controls src={outUrl} className="w-full" />
        </div>
      )}
    </div>
  );
};
