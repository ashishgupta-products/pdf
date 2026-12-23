import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Copy, Check, Download, Upload, Trash2 } from 'lucide-react';
import { downloadBlob, loadImageFromFile, canvasToBlob } from './toolUtils';
import type { DroppedPayload } from '../types/jellykit';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. SOCIAL IMAGE STUDIO (11 PRESET TOOLS) ---------------- */
export type SocialPresetId =
  | 'ig-post'
  | 'ig-portrait'
  | 'ig-story'
  | 'x-post'
  | 'x-header'
  | 'li-post'
  | 'li-banner'
  | 'yt-thumb'
  | 'yt-banner'
  | 'fb-cover'
  | 'og'
  | 'pin'
  | 'pfp';

const SOCIAL_PRESETS: { id: SocialPresetId; label: string; w: number; h: number; safeNote?: string }[] = [
  { id: 'ig-post', label: 'Instagram Post (1080×1080)', w: 1080, h: 1080 },
  { id: 'ig-portrait', label: 'Instagram Portrait (1080×1350)', w: 1080, h: 1350 },
  { id: 'ig-story', label: 'Instagram Story / Reel (1080×1920)', w: 1080, h: 1920, safeNote: 'Top & bottom 14% safe margin' },
  { id: 'x-post', label: 'X / Twitter Post (1600×900)', w: 1600, h: 900 },
  { id: 'x-header', label: 'X / Twitter Header (1500×500)', w: 1500, h: 500, safeNote: 'Bottom-left avatar overlap zone' },
  { id: 'li-post', label: 'LinkedIn Post (1200×627)', w: 1200, h: 627 },
  { id: 'li-banner', label: 'LinkedIn Banner (1584×396)', w: 1584, h: 396, safeNote: 'Left avatar overlap zone' },
  { id: 'yt-thumb', label: 'YouTube Thumbnail (1280×720)', w: 1280, h: 720 },
  { id: 'yt-banner', label: 'YouTube Banner (2560×1440)', w: 2560, h: 1440, safeNote: 'Center 1546×423 safe area' },
  { id: 'fb-cover', label: 'Facebook Cover (1640×624)', w: 1640, h: 624 },
  { id: 'og', label: 'Open Graph (1200×630)', w: 1200, h: 630 },
  { id: 'pin', label: 'Pinterest Pin (1000×1500)', w: 1000, h: 1500 },
  { id: 'pfp', label: 'Profile Picture (800×800)', w: 800, h: 800 },
];

export const SocialImageStudioTool: React.FC<{
  defaultPreset?: SocialPresetId;
  defaultRound?: boolean;
  initialPayload?: DroppedPayload;
  onRecordFile?: (f: File) => void;
}> = ({ defaultPreset = 'ig-post', defaultRound = false, initialPayload, onRecordFile }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [presetId, setPresetId] = useState<SocialPresetId>(defaultPreset);
  const [roundCrop, setRoundCrop] = useState(defaultRound);
  const [showSafeGuide, setShowSafeGuide] = useState(true);
  const [bgStyle, setBgStyle] = useState<'mesh' | 'linear' | 'radial' | 'solid' | 'dots' | 'grid'>('mesh');
  const [c1, setC1] = useState('#eb5219');
  const [c2, setC2] = useState('#7c3aed');
  const [c3, setC3] = useState('#181817');
  const [headline, setHeadline] = useState('Local-First Social Graphics');
  const [subtitle, setSubtitle] = useState('Designed privately in your browser');
  const [textColor, setTextColor] = useState('#ffffff');
  const [backdrop, setBackdrop] = useState<'card' | 'dark' | 'none'>('card');
  const [align, setAlign] = useState<'center' | 'left'>('center');
  const [textScale, setTextScale] = useState(100);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [photoFit, setPhotoFit] = useState<'cover' | 'contain'>('cover');

  const preset = SOCIAL_PRESETS.find((p) => p.id === presetId) ?? SOCIAL_PRESETS[0];

  useEffect(() => {
    setPresetId(defaultPreset);
    setRoundCrop(defaultRound);
  }, [defaultPreset, defaultRound]);

  const loadPhoto = async (f: File) => {
    onRecordFile?.(f);
    const img = await loadImageFromFile(f);
    setPhoto(img);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void loadPhoto(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const drawCanvas = (includeGuide: boolean) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const { w, h } = preset;
    c.width = w;
    c.height = h;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    if (roundCrop) {
      const r = Math.min(w, h) / 2;
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, r, 0, Math.PI * 2);
      ctx.clip();
    }

    // Background
    if (bgStyle === 'solid') {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
    } else if (bgStyle === 'linear') {
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, c1);
      g.addColorStop(1, c2);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else if (bgStyle === 'radial') {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, Math.max(w, h) * 0.65);
      g.addColorStop(0, c1);
      g.addColorStop(1, c3);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.fillStyle = c3;
      ctx.fillRect(0, 0, w, h);
      if (bgStyle === 'mesh') {
        const g1 = ctx.createRadialGradient(w * 0.25, h * 0.25, 0, w * 0.25, h * 0.25, Math.max(w, h) * 0.6);
        g1.addColorStop(0, c1);
        g1.addColorStop(1, 'transparent');
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, w, h);

        const g2 = ctx.createRadialGradient(w * 0.8, h * 0.75, 0, w * 0.8, h * 0.75, Math.max(w, h) * 0.6);
        g2.addColorStop(0, c2);
        g2.addColorStop(1, 'transparent');
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, w, h);
      } else if (bgStyle === 'dots') {
        ctx.fillStyle = c1;
        const step = Math.round(Math.min(w, h) / 18);
        for (let x = step / 2; x < w; x += step) {
          for (let y = step / 2; y < h; y += step) {
            ctx.beginPath();
            ctx.arc(x, y, step * 0.14, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (bgStyle === 'grid') {
        ctx.strokeStyle = c1;
        ctx.globalAlpha = 0.28;
        ctx.lineWidth = 2;
        const step = Math.round(Math.min(w, h) / 14);
        for (let x = 0; x < w; x += step) {
          ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
        }
        for (let y = 0; y < h; y += step) {
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }

    // Optional Photo
    if (photo) {
      const scale =
        photoFit === 'cover'
          ? Math.max(w / photo.width, h / photo.height)
          : Math.min(w / photo.width, h / photo.height);
      const dw = photo.width * scale;
      const dh = photo.height * scale;
      ctx.drawImage(photo, (w - dw) / 2, (h - dh) / 2, dw, dh);
    }

    // Text overlay
    if (headline.trim() || subtitle.trim()) {
      const baseFont = Math.round(Math.min(w, h) * 0.068 * (textScale / 100));
      const subFont = Math.round(baseFont * 0.48);
      if (backdrop === 'dark') {
        ctx.fillStyle = 'rgba(0,0,0,0.45)';
        ctx.fillRect(0, 0, w, h);
      } else if (backdrop === 'card') {
        const cw = w * 0.78;
        const ch = baseFont * 3.4;
        ctx.fillStyle = 'rgba(18,18,17,0.68)';
        ctx.beginPath();
        ctx.roundRect((w - cw) / 2, (h - ch) / 2, cw, ch, Math.round(baseFont * 0.4));
        ctx.fill();
      }
      ctx.fillStyle = textColor;
      ctx.textAlign = align;
      const tx = align === 'center' ? w / 2 : w * 0.14;
      ctx.font = `700 ${baseFont}px sans-serif`;
      if (headline.trim()) ctx.fillText(headline, tx, h / 2 - subFont * 0.25, w * 0.74);
      if (subtitle.trim()) {
        ctx.globalAlpha = 0.88;
        ctx.font = `500 ${subFont}px sans-serif`;
        ctx.fillText(subtitle, tx, h / 2 + baseFont * 0.78, w * 0.74);
        ctx.globalAlpha = 1;
      }
    }

    ctx.restore();

    if (includeGuide && showSafeGuide && preset.safeNote) {
      ctx.save();
      ctx.strokeStyle = '#ff5e24';
      ctx.setLineDash([12, 8]);
      ctx.lineWidth = 4;
      if (preset.id === 'ig-story') {
        ctx.strokeRect(48, h * 0.14, w - 96, h * 0.72);
      } else if (preset.id === 'yt-banner') {
        const sw = 1546, sh = 423;
        ctx.strokeRect((w - sw) / 2, (h - sh) / 2, sw, sh);
      } else if (preset.id === 'x-header' || preset.id === 'li-banner') {
        ctx.beginPath();
        ctx.arc(w * 0.14, h * 0.85, Math.min(w, h) * 0.28, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    drawCanvas(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetId, roundCrop, showSafeGuide, bgStyle, c1, c2, c3, headline, subtitle, textColor, backdrop, align, textScale, photo, photoFit]);

  const exportImage = async (mime: 'image/png' | 'image/jpeg') => {
    drawCanvas(false);
    if (!canvasRef.current) return;
    const blob = await canvasToBlob(canvasRef.current, mime, 0.92);
    downloadBlob(blob, `${preset.id}-${preset.w}x${preset.h}.${mime === 'image/png' ? 'png' : 'jpg'}`);
    drawCanvas(true);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
      <div className="lg:col-span-7 space-y-3">
        <div
          className="glass-recessed rounded-xl p-4 flex items-center justify-center min-h-[280px]"
          style={{
            backgroundImage:
              'linear-gradient(45deg, rgba(127,127,127,0.12) 25%, transparent 25%), linear-gradient(-45deg, rgba(127,127,127,0.12) 25%, transparent 25%)',
            backgroundSize: '20px 20px',
          }}
        >
          <canvas ref={canvasRef} className="max-h-[400px] max-w-full rounded shadow-md" />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--text-muted)]">
          <span>{preset.label}{preset.safeNote ? ` · ${preset.safeNote}` : ''}</span>
          <div className="flex gap-2">
            <button type="button" onClick={() => void exportImage('image/jpeg')} className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 font-sans font-semibold text-[var(--text-primary)]">
              <Download className="h-3.5 w-3.5" /> JPG
            </button>
            <button type="button" onClick={() => void exportImage('image/png')} className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-1.5 font-sans font-semibold">
              <Download className="h-3.5 w-3.5" /> PNG
            </button>
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 glass-recessed rounded-lg p-4 space-y-3.5 text-xs">
        <label className="block space-y-1">
          <span className="font-semibold">Platform Size</span>
          <select value={presetId} onChange={(e) => setPresetId(e.target.value as SocialPresetId)} className="glass-panel w-full rounded px-2.5 py-2 font-semibold">
            {SOCIAL_PRESETS.map((p) => (
              <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">{p.label}</option>
            ))}
          </select>
        </label>

        <div className="flex flex-wrap gap-3">
          <label className="flex items-center gap-1.5 cursor-pointer">
            <input type="checkbox" checked={roundCrop} onChange={(e) => setRoundCrop(e.target.checked)} />
            <span>Round (circle PNG)</span>
          </label>
          {preset.safeNote && (
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={showSafeGuide} onChange={(e) => setShowSafeGuide(e.target.checked)} />
              <span>Safe-area guide</span>
            </label>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-[var(--border-plate)]">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void loadPhoto(f);
              e.target.value = '';
            }}
          />
          <button type="button" onClick={() => fileInputRef.current?.click()} className="glass-pill inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-semibold">
            <Upload className="h-3.5 w-3.5" /> {photo ? 'Replace Photo' : 'Add Photo'}
          </button>
          {photo && (
            <>
              <select value={photoFit} onChange={(e) => setPhotoFit(e.target.value as typeof photoFit)} className="glass-panel rounded px-2 py-1.5">
                <option value="cover" className="bg-white dark:bg-slate-900">Cover</option>
                <option value="contain" className="bg-white dark:bg-slate-900">Contain</option>
              </select>
              <button type="button" onClick={() => setPhoto(null)} className="text-rose-500 p-1"><Trash2 className="h-3.5 w-3.5" /></button>
            </>
          )}
        </div>

        <div className="space-y-2 pt-1 border-t border-[var(--border-plate)]">
          <div className="flex items-center justify-between">
            <span className="font-semibold">Background</span>
            <select value={bgStyle} onChange={(e) => setBgStyle(e.target.value as typeof bgStyle)} className="glass-panel rounded px-2 py-1">
              {['mesh', 'linear', 'radial', 'solid', 'dots', 'grid'].map((b) => (
                <option key={b} value={b} className="bg-white dark:bg-slate-900">{b}</option>
              ))}
            </select>
          </div>
          <div className="flex gap-2">
            <input type="color" aria-label="Background accent color 1" value={c1} onChange={(e) => setC1(e.target.value)} className="h-8 w-full rounded border border-black/15 dark:border-white/30 bg-transparent p-0.5 cursor-pointer" />
            <input type="color" aria-label="Background accent color 2" value={c2} onChange={(e) => setC2(e.target.value)} className="h-8 w-full rounded border border-black/15 dark:border-white/30 bg-transparent p-0.5 cursor-pointer" />
            <input type="color" aria-label="Background base color 3" value={c3} onChange={(e) => setC3(e.target.value)} className="h-8 w-full rounded border border-black/15 dark:border-white/30 bg-transparent p-0.5 cursor-pointer" />
          </div>
        </div>

        <div className="space-y-2 pt-1 border-t border-[var(--border-plate)]">
          <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} placeholder="Headline (leave blank for image-only)" className="glass-panel w-full rounded px-2.5 py-1.5" />
          <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle" className="glass-panel w-full rounded px-2.5 py-1.5" />
          <div className="flex flex-wrap items-center gap-2">
            <select value={backdrop} onChange={(e) => setBackdrop(e.target.value as typeof backdrop)} className="glass-panel rounded px-2 py-1">
              <option value="card" className="bg-white dark:bg-slate-900">Card Backdrop</option>
              <option value="dark" className="bg-white dark:bg-slate-900">Dark Dim</option>
              <option value="none" className="bg-white dark:bg-slate-900">No Backdrop</option>
            </select>
            <select value={align} onChange={(e) => setAlign(e.target.value as typeof align)} className="glass-panel rounded px-2 py-1">
              <option value="center" className="bg-white dark:bg-slate-900">Center</option>
              <option value="left" className="bg-white dark:bg-slate-900">Left</option>
            </select>
            <input type="color" value={textColor} onChange={(e) => setTextColor(e.target.value)} className="h-7 w-9 rounded cursor-pointer ml-auto" />
          </div>
          <label className="block space-y-1">
            <div className="flex justify-between"><span>Text Size</span><span className="font-mono">{textScale}%</span></div>
            <input type="range" min={40} max={180} value={textScale} onChange={(e) => setTextScale(Number(e.target.value))} className="w-full" />
          </label>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. SOCIAL CHARACTER COUNTER ---------------- */
const PLATFORM_LIMITS = [
  { name: 'X / Twitter Post', limit: 280 },
  { name: 'Bluesky Post', limit: 300 },
  { name: 'Threads Post', limit: 500 },
  { name: 'Instagram Caption', limit: 2200 },
  { name: 'TikTok Caption', limit: 2200 },
  { name: 'LinkedIn Post', limit: 3000 },
  { name: 'YouTube Title', limit: 100 },
  { name: 'YouTube Description', limit: 5000 },
  { name: 'SEO Title Tag', limit: 60 },
  { name: 'SEO Meta Description', limit: 160 },
  { name: 'SMS Segment', limit: 160 },
];

export const SocialCharCounterTool: React.FC = () => {
  const [text, setText] = useState('Shipping 33 local-first social media tools right in your browser! #webdev #privacy');
  const len = Array.from(text).length;
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const hashtags = (text.match(/#[A-Za-z0-9_]+/g) ?? []).length;

  return (
    <div className="space-y-4">
      <textarea
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Write or paste your social post..."
        className="glass-recessed w-full rounded-lg p-3.5 text-sm text-[var(--text-primary)] focus:outline-none"
      />
      <div className="flex flex-wrap gap-3 font-mono text-xs">
        <span className="glass-pill rounded px-3 py-1">Characters: <strong>{len}</strong></span>
        <span className="glass-pill rounded px-3 py-1">Words: <strong>{words}</strong></span>
        <span className="glass-pill rounded px-3 py-1">Hashtags: <strong>{hashtags}</strong></span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {PLATFORM_LIMITS.map((p) => {
          const pct = Math.min(100, Math.round((len / p.limit) * 100));
          const over = len > p.limit;
          return (
            <div key={p.name} className="glass-recessed rounded-lg p-3 space-y-1.5">
              <div className="flex justify-between text-xs font-semibold">
                <span>{p.name}</span>
                <span className={`font-mono ${over ? 'text-rose-500 font-bold' : 'text-[var(--text-secondary)]'}`}>
                  {len} / {p.limit.toLocaleString()}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-[var(--surface-plate)] overflow-hidden">
                <div className={`h-full ${over ? 'bg-rose-500' : 'bg-[var(--accent)]'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 3. CAPTION & LINE BREAK FORMATTER ---------------- */
export const CaptionFormatterTool: React.FC<{ lineBreakOnly?: boolean }> = ({ lineBreakOnly = false }) => {
  const [input, setInput] = useState(
    'Golden hour at the pier 🌅 #sunset\n\nTaking a quiet walk before the weekend wraps up.\n\n#photography #travel'
  );
  const [igSafe, setIgSafe] = useState(true);
  const [trimLines, setTrimLines] = useState(true);
  const [collapseSpaces, setCollapseSpaces] = useState(true);
  const [moveHashtags, setMoveHashtags] = useState(!lineBreakOnly);
  const [sepStyle, setSepStyle] = useState<'dots' | 'blank'>('dots');
  const { copiedKey, copy } = useCopyFlag();

  const formatted = useMemo(() => {
    let lines = input.replace(/\r\n/g, '\n').split('\n');
    if (trimLines) lines = lines.map((l) => l.trim());
    if (collapseSpaces) lines = lines.map((l) => l.replace(/[ \t]{2,}/g, ' '));

    let hashtags: string[] = [];
    if (moveHashtags && !lineBreakOnly) {
      const tagSet = new Set<string>();
      lines = lines.map((l) =>
        l
          .replace(/#[A-Za-z0-9_]+/g, (m) => {
            tagSet.add(m);
            return '';
          })
          .replace(/[ \t]{2,}/g, ' ')
          .trim()
      );
      hashtags = Array.from(tagSet);
      while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
    }

    const mapped = lines.map((l) => (l === '' && igSafe ? '\u2800' : l));
    let out = mapped.join('\n');
    if (hashtags.length > 0) {
      const sep = sepStyle === 'dots' ? '\n.\n.\n.\n' : `\n${igSafe ? '\u2800' : ''}\n`;
      out += `${sep}${hashtags.join(' ')}`;
    }
    return out;
  }, [input, igSafe, trimLines, collapseSpaces, moveHashtags, sepStyle, lineBreakOnly]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={igSafe} onChange={(e) => setIgSafe(e.target.checked)} /><span>Instagram-safe blank lines (⠀)</span></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={trimLines} onChange={(e) => setTrimLines(e.target.checked)} /><span>Trim lines</span></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={collapseSpaces} onChange={(e) => setCollapseSpaces(e.target.checked)} /><span>Collapse spaces</span></label>
        {!lineBreakOnly && (
          <>
            <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={moveHashtags} onChange={(e) => setMoveHashtags(e.target.checked)} /><span>Move hashtags to end</span></label>
            {moveHashtags && (
              <select value={sepStyle} onChange={(e) => setSepStyle(e.target.value as typeof sepStyle)} className="glass-pill rounded px-2.5 py-1 font-semibold bg-transparent">
                <option value="dots" className="bg-white dark:bg-slate-900">Dots separator</option>
                <option value="blank" className="bg-white dark:bg-slate-900">Blank line</option>
              </select>
            )}
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} className="glass-recessed w-full rounded-lg p-3.5 text-sm" />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {Array.from(formatted).length} / 2,200 chars (Instagram)
            </span>
            <button type="button" onClick={() => void copy(formatted, 'cap')} className="hw-primary inline-flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold">
              {copiedKey === 'cap' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedKey === 'cap' ? 'Copied' : 'Copy Formatted'}
            </button>
          </div>
          <pre className="glass-recessed min-h-[196px] w-full rounded-lg p-3.5 text-sm whitespace-pre-wrap font-sans text-[var(--text-primary)]">
            {formatted}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. HASHTAG FORMATTER & THREAD SPLITTER ---------------- */
export const HashtagFormatterTool: React.FC = () => {
  const [input, setInput] = useState('web development, UI design, local first apps, photography, web development');
  const [style, setStyle] = useState<'camel' | 'lower'>('camel');
  const { copiedKey, copy } = useCopyFlag();

  const tags = useMemo(() => {
    const items = input.split(/[,\n]+/).map((s) => s.trim()).filter(Boolean);
    const out = items.map((phrase) => {
      const words = phrase.replace(/^#+/, '').replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
      if (words.length === 0) return '';
      const body =
        style === 'camel'
          ? words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('')
          : words.map((w) => w.toLowerCase()).join('');
      return `#${body}`;
    }).filter(Boolean);
    return Array.from(new Set(out));
  }, [input, style]);

  const joined = tags.join(' ');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setStyle('camel')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${style === 'camel' ? 'hw-primary' : 'glass-pill'}`}>#CamelCase</button>
        <button type="button" onClick={() => setStyle('lower')} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${style === 'lower' ? 'hw-primary' : 'glass-pill'}`}>#lowercase</button>
        <span className="font-mono text-xs text-[var(--text-muted)]">{tags.length} unique tags</span>
        <button type="button" onClick={() => void copy(joined, 'tags')} className="hw-primary ml-auto rounded-md px-3.5 py-1.5 text-xs font-semibold">
          {copiedKey === 'tags' ? 'Copied' : 'Copy Hashtags'}
        </button>
      </div>
      <textarea rows={4} value={input} onChange={(e) => setInput(e.target.value)} placeholder="Comma or newline-separated topics..." className="glass-recessed w-full rounded-lg p-3.5 text-xs" />
      <div className="glass-recessed rounded-lg p-4 font-mono text-sm text-[var(--accent)] break-words">{joined}</div>
    </div>
  );
};

export const ThreadSplitterTool: React.FC = () => {
  const [text, setText] = useState(
    'Building local-first web tools means your files never leave your device. There is no server queue, no rate limit, and no account required.\n\nWhether you are formatting JSON, editing a PDF, or resizing images for social posts, everything runs right inside your browser tab using Web APIs and Canvas.'
  );
  const [limit, setLimit] = useState(280);
  const [addNumbers, setAddNumbers] = useState(true);
  const { copiedKey, copy } = useCopyFlag();

  const posts = useMemo(() => {
    const reserve = addNumbers ? 8 : 0;
    const maxLen = Math.max(40, limit - reserve);
    const words = text.trim().split(/\s+/).filter(Boolean);
    const chunks: string[] = [];
    let cur = '';
    for (const w of words) {
      const candidate = cur ? `${cur} ${w}` : w;
      if (candidate.length <= maxLen) {
        cur = candidate;
      } else {
        if (cur) chunks.push(cur);
        cur = w;
      }
    }
    if (cur) chunks.push(cur);
    return addNumbers ? chunks.map((c, i) => `${c} (${i + 1}/${chunks.length})`) : chunks;
  }, [text, limit, addNumbers]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <select value={limit} onChange={(e) => setLimit(Number(e.target.value))} className="glass-pill rounded-md px-3 py-1.5 font-semibold bg-transparent">
          <option value={280} className="bg-white dark:bg-slate-900">X / Twitter (280)</option>
          <option value={300} className="bg-white dark:bg-slate-900">Bluesky (300)</option>
          <option value={500} className="bg-white dark:bg-slate-900">Threads / Mastodon (500)</option>
        </select>
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input type="checkbox" checked={addNumbers} onChange={(e) => setAddNumbers(e.target.checked)} />
          <span>Add (1/N) numbering</span>
        </label>
        <span className="ml-auto font-mono text-[var(--accent)] font-bold">{posts.length} post{posts.length === 1 ? '' : 's'}</span>
      </div>
      <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed w-full rounded-lg p-3.5 text-sm" />
      <div className="space-y-2.5">
        {posts.map((p, i) => (
          <div key={i} className="glass-recessed rounded-lg p-3.5 flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="font-mono text-[10px] text-[var(--text-muted)]">Post {i + 1} · {p.length}/{limit} chars</div>
              <div className="text-sm text-[var(--text-primary)]">{p}</div>
            </div>
            <button type="button" onClick={() => void copy(p, `th-${i}`)} className="glass-pill shrink-0 rounded px-2.5 py-1 text-xs font-semibold">
              {copiedKey === `th-${i}` ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
