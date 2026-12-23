import React, { useState, useMemo } from 'react';
import { Copy, Check, RefreshCw, Plus, Trash2, Download } from 'lucide-react';
import { downloadBlob } from './toolUtils';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean.padEnd(6, '0');
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHexStr(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0, g = 0, b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return rgbToHexStr((r + m) * 255, (g + m) * 255, (b + m) * 255);
}

function hexToHslTuple(hex: string): [number, number, number] {
  const [r, g, b] = hexToRgbTuple(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
}

function adjustHexBrightness(hex: string, factor: number): string {
  const [r, g, b] = hexToRgbTuple(hex);
  return rgbToHexStr(r + factor, g + factor, b + factor);
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = hexToRgbTuple(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

/* ---------------- 1. GRADIENT GENERATOR ---------------- */
interface GradStop {
  color: string;
  pos: number;
}

const GRADIENT_PRESETS: { name: string; type: 'linear' | 'radial' | 'conic'; angle: number; stops: GradStop[] }[] = [
  { name: 'Dusk', type: 'linear', angle: 135, stops: [{ color: '#eb5219', pos: 0 }, { color: '#7c3aed', pos: 100 }] },
  { name: 'Ocean', type: 'linear', angle: 120, stops: [{ color: '#0ea5e9', pos: 0 }, { color: '#2563eb', pos: 55 }, { color: '#1e1b4b', pos: 100 }] },
  { name: 'Ember', type: 'radial', angle: 0, stops: [{ color: '#fbbf24', pos: 0 }, { color: '#ea580c', pos: 50 }, { color: '#450a0a', pos: 100 }] },
  { name: 'Mint', type: 'linear', angle: 135, stops: [{ color: '#34d399', pos: 0 }, { color: '#0f766e', pos: 100 }] },
  { name: 'Slate', type: 'linear', angle: 160, stops: [{ color: '#334155', pos: 0 }, { color: '#0f172a', pos: 100 }] },
  { name: 'Aurora', type: 'conic', angle: 45, stops: [{ color: '#06b6d4', pos: 0 }, { color: '#8b5cf6', pos: 50 }, { color: '#ec4899', pos: 80 }, { color: '#06b6d4', pos: 100 }] },
];

export const GradientGeneratorTool: React.FC = () => {
  const [type, setType] = useState<'linear' | 'radial' | 'conic'>('linear');
  const [angle, setAngle] = useState(135);
  const [stops, setStops] = useState<GradStop[]>([
    { color: '#eb5219', pos: 0 },
    { color: '#7c3aed', pos: 100 },
  ]);
  const [exportW, setExportW] = useState(1600);
  const [exportH, setExportH] = useState(900);
  const { copiedKey, copy } = useCopyFlag();

  const sortedStops = useMemo(() => [...stops].sort((a, b) => a.pos - b.pos), [stops]);
  const stopsStr = sortedStops.map((s) => `${s.color} ${s.pos}%`).join(', ');
  const cssVal =
    type === 'linear'
      ? `linear-gradient(${angle}deg, ${stopsStr})`
      : type === 'radial'
        ? `radial-gradient(circle at center, ${stopsStr})`
        : `conic-gradient(from ${angle}deg at 50% 50%, ${stopsStr})`;
  const cssRule = `background: ${cssVal};`;

  const randomize = () => {
    const h1 = Math.floor(Math.random() * 360);
    const h2 = (h1 + 50 + Math.floor(Math.random() * 140)) % 360;
    setAngle(Math.floor(Math.random() * 360));
    setStops([
      { color: hslToHex(h1, 82, 58), pos: 0 },
      { color: hslToHex(h2, 78, 48), pos: 100 },
    ]);
  };

  const exportPng = () => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(4096, Math.max(64, exportW));
    canvas.height = Math.min(4096, Math.max(64, exportH));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let grad: CanvasGradient;
    if (type === 'radial') {
      grad = ctx.createRadialGradient(
        canvas.width / 2,
        canvas.height / 2,
        0,
        canvas.width / 2,
        canvas.height / 2,
        Math.max(canvas.width, canvas.height) / 2
      );
    } else {
      const rad = ((angle - 90) * Math.PI) / 180;
      const dx = Math.cos(rad) * (canvas.width / 2);
      const dy = Math.sin(rad) * (canvas.height / 2);
      grad = ctx.createLinearGradient(
        canvas.width / 2 - dx,
        canvas.height / 2 - dy,
        canvas.width / 2 + dx,
        canvas.height / 2 + dy
      );
    }
    sortedStops.forEach((s) => grad.addColorStop(s.pos / 100, s.color));
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    canvas.toBlob((b) => {
      if (b) downloadBlob(b, 'gradient.png');
    }, 'image/png');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-4">
        <div
          className="h-64 sm:h-72 w-full rounded-xl border border-[var(--border-plate)] shadow-inner"
          style={{ background: cssVal }}
        />
        <div className="glass-recessed rounded-lg p-3.5 flex items-center justify-between gap-3">
          <code className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap font-mono text-xs text-[var(--text-primary)]">
            {cssRule}
          </code>
          <button
            type="button"
            onClick={() => void copy(cssRule, 'grad')}
            className="hw-primary shrink-0 inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            {copiedKey === 'grad' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === 'grad' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <div className="space-y-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Presets</div>
          <div className="flex flex-wrap gap-2">
            {GRADIENT_PRESETS.map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => {
                  setType(p.type);
                  setAngle(p.angle);
                  setStops(p.stops);
                }}
                className="glass-pill inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium"
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${p.stops.map((s) => s.color).join(', ')})`,
                  }}
                />
                {p.name}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="lg:col-span-5 glass-recessed rounded-lg p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex gap-1">
            {(['linear', 'radial', 'conic'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`rounded-md px-2.5 py-1.5 text-xs font-semibold capitalize ${
                  type === t ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={randomize}
            className="glass-pill inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold"
          >
            <RefreshCw className="h-3 w-3" /> Randomize
          </button>
        </div>

        {type !== 'radial' && (
          <label className="block space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-semibold text-[var(--text-secondary)]">Angle</span>
              <span className="font-mono">{angle}°</span>
            </div>
            <input type="range" min={0} max={360} value={angle} onChange={(e) => setAngle(Number(e.target.value))} className="w-full" />
          </label>
        )}

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Color Stops</span>
            <button
              type="button"
              onClick={() => setStops((prev) => [...prev, { color: '#38bdf8', pos: 50 }])}
              className="text-xs font-semibold text-[var(--accent)] inline-flex items-center gap-1"
            >
              <Plus className="h-3 w-3" /> Add Stop
            </button>
          </div>
          {stops.map((st, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="color"
                value={st.color}
                onChange={(e) =>
                  setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, color: e.target.value } : s)))
                }
                className="h-8 w-9 rounded cursor-pointer"
              />
              <input
                type="text"
                value={st.color}
                onChange={(e) =>
                  setStops((prev) => prev.map((s, i) => (i === idx ? { ...s, color: e.target.value } : s)))
                }
                className="glass-panel w-20 rounded px-2 py-1 font-mono text-xs"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={st.pos}
                onChange={(e) =>
                  setStops((prev) =>
                    prev.map((s, i) => (i === idx ? { ...s, pos: Math.max(0, Math.min(100, Number(e.target.value))) } : s))
                  )
                }
                className="glass-panel w-14 rounded px-2 py-1 font-mono text-xs text-center"
              />
              <span className="text-xs text-[var(--text-muted)]">%</span>
              {stops.length > 2 && (
                <button
                  type="button"
                  onClick={() => setStops((prev) => prev.filter((_, i) => i !== idx))}
                  className="text-[var(--text-muted)] hover:text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-[var(--border-plate)] space-y-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Export PNG</div>
          <div className="flex items-center gap-2">
            <input type="number" value={exportW} onChange={(e) => setExportW(Number(e.target.value))} className="glass-panel w-20 rounded px-2 py-1 font-mono text-xs" />
            <span className="text-xs text-[var(--text-muted)]">×</span>
            <input type="number" value={exportH} onChange={(e) => setExportH(Number(e.target.value))} className="glass-panel w-20 rounded px-2 py-1 font-mono text-xs" />
            <button
              type="button"
              onClick={exportPng}
              className="glass-pill ml-auto inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" /> PNG
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. PALETTE GENERATOR ---------------- */
export const PaletteGeneratorTool: React.FC = () => {
  const [base, setBase] = useState('#EB5219');
  const [harmony, setHarmony] = useState<'complementary' | 'analogous' | 'triadic' | 'split' | 'tetradic' | 'mono'>('analogous');
  const { copiedKey, copy } = useCopyFlag();

  const [h, s, l] = useMemo(() => hexToHslTuple(base), [base]);
  const [hexDraft, setHexDraft] = useState(base);

  const commitColor = (next: string) => {
    const upper = next.toUpperCase();
    setBase(upper);
    setHexDraft(upper);
  };

  const harmonyColors = useMemo(() => {
    switch (harmony) {
      case 'complementary':
        return [base, hslToHex(h + 180, s, l)];
      case 'analogous':
        return [hslToHex(h - 30, s, l), base, hslToHex(h + 30, s, l), hslToHex(h + 60, s, l)];
      case 'triadic':
        return [base, hslToHex(h + 120, s, l), hslToHex(h + 240, s, l)];
      case 'split':
        return [base, hslToHex(h + 150, s, l), hslToHex(h + 210, s, l)];
      case 'tetradic':
        return [base, hslToHex(h + 90, s, l), hslToHex(h + 180, s, l), hslToHex(h + 270, s, l)];
      case 'mono':
        return [25, 40, 55, 70, 85].map((ln) => hslToHex(h, s, ln));
    }
  }, [base, harmony, h, s, l]);

  const scale = useMemo(() => {
    const steps = [
      { stop: 50, l: 96 }, { stop: 100, l: 91 }, { stop: 200, l: 83 }, { stop: 300, l: 72 },
      { stop: 400, l: 61 }, { stop: 500, l: 50 }, { stop: 600, l: 42 }, { stop: 700, l: 34 },
      { stop: 800, l: 26 }, { stop: 900, l: 18 }, { stop: 950, l: 11 },
    ];
    return steps.map((st) => ({ stop: st.stop, hex: hslToHex(h, s, st.l) }));
  }, [h, s]);

  const cssVars = scale.map((st) => `  --color-${st.stop}: ${st.hex};`).join('\n');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="glass-recessed rounded-lg px-3 py-2 flex items-center gap-2">
          <input
            type="color"
            value={base}
            onChange={(e) => commitColor(e.target.value)}
            className="h-7 w-8 cursor-pointer"
          />
          <input
            type="text"
            value={hexDraft}
            onChange={(e) => {
              const raw = e.target.value;
              setHexDraft(raw);
              const normalized = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`;
              if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
                setBase(normalized.toUpperCase());
              } else if (/^#[0-9a-fA-F]{3}$/.test(normalized)) {
                const [, a, b, c] = normalized;
                setBase(`#${a}${a}${b}${b}${c}${c}`.toUpperCase());
              }
            }}
            onBlur={() => setHexDraft(base)}
            placeholder="#EB5219"
            className="w-20 bg-transparent font-mono text-xs font-bold focus:outline-none"
          />
        </div>
        <select
          value={harmony}
          onChange={(e) => setHarmony(e.target.value as typeof harmony)}
          className="glass-pill rounded-lg px-3 py-2 text-xs font-semibold bg-transparent"
        >
          <option value="analogous" className="bg-white dark:bg-slate-900">Analogous</option>
          <option value="complementary" className="bg-white dark:bg-slate-900">Complementary</option>
          <option value="triadic" className="bg-white dark:bg-slate-900">Triadic</option>
          <option value="split" className="bg-white dark:bg-slate-900">Split-Complementary</option>
          <option value="tetradic" className="bg-white dark:bg-slate-900">Tetradic</option>
          <option value="mono" className="bg-white dark:bg-slate-900">Monochromatic</option>
        </select>
        <button
          type="button"
          onClick={() => void copy(`:root {\n${cssVars}\n}`, 'vars')}
          className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold"
        >
          {copiedKey === 'vars' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'vars' ? 'Copied CSS Vars' : 'Copy CSS Variables'}
        </button>
      </div>

      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Color Harmony (click swatch to copy)</div>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5">
          {harmonyColors.map((hex, i) => (
            <button
              key={`${hex}-${i}`}
              type="button"
              onClick={() => void copy(hex, `h-${i}`)}
              className="rounded-lg h-20 p-3 flex flex-col justify-end text-left border border-black/10 transition hover:scale-[1.02]"
              style={{ backgroundColor: hex, color: isDarkHex(hex) ? '#ffffff' : '#181817' }}
            >
              <span className="font-mono text-xs font-bold">{copiedKey === `h-${i}` ? 'Copied!' : hex}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">50–950 Shade &amp; Tint Scale</div>
        <div className="grid grid-cols-2 sm:grid-cols-6 lg:grid-cols-11 gap-1.5">
          {scale.map((st) => (
            <button
              key={st.stop}
              type="button"
              onClick={() => void copy(st.hex, `s-${st.stop}`)}
              className="rounded-lg h-20 p-2 flex flex-col justify-between text-left border border-black/10"
              style={{ backgroundColor: st.hex, color: isDarkHex(st.hex) ? '#ffffff' : '#181817' }}
            >
              <span className="font-mono text-[10px] font-bold opacity-80">{st.stop}</span>
              <span className="font-mono text-[10px] font-semibold">
                {copiedKey === `s-${st.stop}` ? 'Copied' : st.hex}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. LAYERED BOX SHADOW GENERATOR ---------------- */
interface ShadowLayer {
  x: number;
  y: number;
  blur: number;
  spread: number;
  color: string;
  opacity: number;
  inset: boolean;
}

const SHADOW_PRESETS: { name: string; layers: ShadowLayer[] }[] = [
  { name: 'Subtle', layers: [{ x: 0, y: 2, blur: 8, spread: 0, color: '#000000', opacity: 0.08, inset: false }] },
  {
    name: 'Medium',
    layers: [
      { x: 0, y: 4, blur: 12, spread: -2, color: '#000000', opacity: 0.12, inset: false },
      { x: 0, y: 2, blur: 4, spread: -1, color: '#000000', opacity: 0.06, inset: false },
    ],
  },
  {
    name: 'Floating',
    layers: [
      { x: 0, y: 20, blur: 40, spread: -12, color: '#000000', opacity: 0.22, inset: false },
      { x: 0, y: 4, blur: 12, spread: -2, color: '#000000', opacity: 0.08, inset: false },
    ],
  },
  { name: 'Inner', layers: [{ x: 0, y: 2, blur: 6, spread: 0, color: '#000000', opacity: 0.2, inset: true }] },
  { name: 'Ring', layers: [{ x: 0, y: 0, blur: 0, spread: 3, color: '#eb5219', opacity: 0.35, inset: false }] },
];

export const ShadowGeneratorTool: React.FC = () => {
  const [layers, setLayers] = useState<ShadowLayer[]>(SHADOW_PRESETS[1].layers);
  const [activeIdx, setActiveIdx] = useState(0);
  const [radius, setRadius] = useState(14);
  const [surfaceBg, setSurfaceBg] = useState('#f3f2ee');
  const [boxBg, setBoxBg] = useState('#ffffff');
  const { copiedKey, copy } = useCopyFlag();

  const cur = layers[activeIdx] ?? layers[0];
  const shadowCss = layers
    .map((l) => {
      const [r, g, b] = hexToRgbTuple(l.color);
      return `${l.inset ? 'inset ' : ''}${l.x}px ${l.y}px ${l.blur}px ${l.spread}px rgba(${r}, ${g}, ${b}, ${l.opacity})`;
    })
    .join(',\n  ');

  const cssOutput = `box-shadow: ${shadowCss};\nborder-radius: ${radius}px;`;

  const updateCur = (patch: Partial<ShadowLayer>) => {
    setLayers((prev) => prev.map((l, i) => (i === activeIdx ? { ...l, ...patch } : l)));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-7 space-y-4">
        <div
          className="h-64 rounded-xl border border-[var(--border-plate)] flex items-center justify-center p-8"
          style={{ backgroundColor: surfaceBg }}
        >
          <div
            className="h-36 w-56 flex items-center justify-center font-mono text-xs font-semibold text-[#181817] border border-black/5"
            style={{ backgroundColor: boxBg, borderRadius: `${radius}px`, boxShadow: shadowCss.replace(/\n/g, ' ') }}
          >
            Preview Card
          </div>
        </div>
        <div className="glass-recessed rounded-lg p-3.5 flex items-start justify-between gap-3">
          <pre className="font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">{cssOutput}</pre>
          <button type="button" onClick={() => void copy(cssOutput, 'sh')} className="hw-primary shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'sh' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SHADOW_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => {
                setLayers(p.layers);
                setActiveIdx(0);
              }}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-5 glass-recessed rounded-lg p-4 space-y-3.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {layers.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setActiveIdx(i)}
              className={`rounded px-2.5 py-1 text-xs font-semibold ${activeIdx === i ? 'hw-primary' : 'glass-pill'}`}
            >
              Layer {i + 1}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setLayers((prev) => [...prev, { x: 0, y: 10, blur: 24, spread: 0, color: '#000000', opacity: 0.14, inset: false }]);
              setActiveIdx(layers.length);
            }}
            className="glass-pill rounded px-2.5 py-1 text-xs font-semibold text-[var(--accent)]"
          >
            + Add
          </button>
          {layers.length > 1 && (
            <button
              type="button"
              onClick={() => {
                setLayers((prev) => prev.filter((_, i) => i !== activeIdx));
                setActiveIdx(0);
              }}
              className="ml-auto text-xs text-rose-500"
            >
              Delete
            </button>
          )}
        </div>

        {(
          [
            ['Offset X', -60, 60, cur.x, (v: number) => updateCur({ x: v })],
            ['Offset Y', -60, 60, cur.y, (v: number) => updateCur({ y: v })],
            ['Blur', 0, 120, cur.blur, (v: number) => updateCur({ blur: v })],
            ['Spread', -40, 60, cur.spread, (v: number) => updateCur({ spread: v })],
          ] as const
        ).map(([lbl, min, max, val, onChange]) => (
          <label key={lbl} className="block text-xs space-y-1">
            <div className="flex justify-between">
              <span>{lbl}</span>
              <span className="font-mono">{val}px</span>
            </div>
            <input type="range" min={min} max={max} value={val} onChange={(e) => onChange(Number(e.target.value))} className="w-full" />
          </label>
        ))}

        <label className="block text-xs space-y-1">
          <div className="flex justify-between">
            <span>Opacity</span>
            <span className="font-mono">{cur.opacity}</span>
          </div>
          <input type="range" min={0} max={1} step={0.01} value={cur.opacity} onChange={(e) => updateCur({ opacity: Number(e.target.value) })} className="w-full" />
        </label>

        <div className="flex items-center justify-between gap-2 text-xs">
          <label className="flex items-center gap-2">
            <span>Shadow Color</span>
            <input type="color" value={cur.color} onChange={(e) => updateCur({ color: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={cur.inset} onChange={(e) => updateCur({ inset: e.target.checked })} />
            <span>Inset</span>
          </label>
        </div>

        <label className="block text-xs space-y-1 pt-2 border-t border-[var(--border-plate)]">
          <div className="flex justify-between">
            <span>Card Border Radius</span>
            <span className="font-mono">{radius}px</span>
          </div>
          <input type="range" min={0} max={64} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" />
        </label>

        <div className="grid grid-cols-2 gap-2 text-xs">
          <label className="flex items-center justify-between glass-panel rounded px-2.5 py-1.5">
            <span>Surface</span>
            <input type="color" value={surfaceBg} onChange={(e) => setSurfaceBg(e.target.value)} />
          </label>
          <label className="flex items-center justify-between glass-panel rounded px-2.5 py-1.5">
            <span>Card</span>
            <input type="color" value={boxBg} onChange={(e) => setBoxBg(e.target.value)} />
          </label>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. BORDER RADIUS & BLOB GENERATORS ---------------- */
export const BorderRadiusTool: React.FC = () => {
  const [linked, setLinked] = useState(false);
  const [tl, setTl] = useState(24);
  const [tr, setTr] = useState(8);
  const [br, setBr] = useState(24);
  const [bl, setBl] = useState(8);
  const { copiedKey, copy } = useCopyFlag();

  const radiusCss = linked || (tl === tr && tr === br && br === bl) ? `${tl}px` : `${tl}px ${tr}px ${br}px ${bl}px`;
  const css = `border-radius: ${radiusCss};`;

  const setCorner = (which: 'tl' | 'tr' | 'br' | 'bl', val: number) => {
    if (linked) {
      setTl(val); setTr(val); setBr(val); setBl(val);
    } else if (which === 'tl') setTl(val);
    else if (which === 'tr') setTr(val);
    else if (which === 'br') setBr(val);
    else setBl(val);
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div className="md:col-span-6 glass-recessed rounded-xl h-64 flex items-center justify-center p-6">
        <div
          className="h-40 w-56 bg-[var(--accent)] text-white flex items-center justify-center font-mono text-xs font-bold shadow-md"
          style={{ borderRadius: radiusCss }}
        >
          {radiusCss}
        </div>
      </div>
      <div className="md:col-span-6 space-y-3">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input type="checkbox" checked={linked} onChange={(e) => setLinked(e.target.checked)} />
            Link all 4 corners
          </label>
          <button type="button" onClick={() => void copy(css, 'br')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'br' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        {(
          [
            ['Top Left', 'tl', tl],
            ['Top Right', 'tr', tr],
            ['Bottom Right', 'br', br],
            ['Bottom Left', 'bl', bl],
          ] as const
        ).map(([lbl, key, val]) => (
          <label key={key} className="block text-xs space-y-1">
            <div className="flex justify-between">
              <span>{lbl}</span>
              <span className="font-mono">{val}px</span>
            </div>
            <input type="range" min={0} max={100} value={val} onChange={(e) => setCorner(key, Number(e.target.value))} className="w-full" />
          </label>
        ))}
        <pre className="glass-recessed rounded-lg p-3 font-mono text-xs">{css}</pre>
      </div>
    </div>
  );
};

export const CssBlobGeneratorTool: React.FC = () => {
  const [vals, setVals] = useState([62, 38, 70, 30, 44, 56, 40, 60]);
  const [color, setColor] = useState('#eb5219');
  const { copiedKey, copy } = useCopyFlag();

  const radius = `${vals[0]}% ${100 - vals[0]}% ${vals[2]}% ${100 - vals[2]}% / ${vals[4]}% ${vals[5]}% ${100 - vals[5]}% ${100 - vals[4]}%`;
  const css = `border-radius: ${radius};`;

  const randomize = () => {
    setVals(Array.from({ length: 8 }, () => 25 + Math.floor(Math.random() * 55)));
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div className="md:col-span-6 glass-recessed rounded-xl h-72 flex items-center justify-center p-6">
        <div className="h-48 w-48 transition-all duration-300" style={{ backgroundColor: color, borderRadius: radius }} />
      </div>
      <div className="md:col-span-6 space-y-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={randomize} className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold">
            <RefreshCw className="h-3.5 w-3.5" /> Randomize Blob
          </button>
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-8 w-10 rounded cursor-pointer" />
          <button type="button" onClick={() => void copy(css, 'blob')} className="glass-pill ml-auto rounded-md px-3 py-2 text-xs font-semibold">
            {copiedKey === 'blob' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        {[0, 2, 4, 5].map((idx) => (
          <label key={idx} className="block text-xs space-y-1">
            <div className="flex justify-between">
              <span>Axis {idx + 1}</span>
              <span className="font-mono">{vals[idx]}%</span>
            </div>
            <input
              type="range"
              min={15}
              max={85}
              value={vals[idx]}
              onChange={(e) => {
                const v = Number(e.target.value);
                setVals((prev) => prev.map((x, i) => (i === idx ? v : x)));
              }}
              className="w-full"
            />
          </label>
        ))}
        <pre className="glass-recessed rounded-lg p-3 font-mono text-xs break-all whitespace-pre-wrap">{css}</pre>
      </div>
    </div>
  );
};

/* ---------------- 5. TEXT SHADOW, GLASS, NEUMORPHISM & NEO-BRUTALISM ---------------- */
export const TextShadowGeneratorTool: React.FC = () => {
  const [text, setText] = useState('JELLYKIT');
  const [x, setX] = useState(3);
  const [y, setY] = useState(4);
  const [blur, setBlur] = useState(0);
  const [color, setColor] = useState('#eb5219');
  const [preset, setPreset] = useState<'soft' | '3d' | 'neon' | 'brutal'>('brutal');
  const { copiedKey, copy } = useCopyFlag();

  const shadow = useMemo(() => {
    if (preset === '3d') return `1px 1px 0 ${color}, 2px 2px 0 ${color}, 3px 3px 0 ${color}, 4px 4px 0 ${color}`;
    if (preset === 'neon') return `0 0 8px ${color}, 0 0 22px ${color}`;
    return `${x}px ${y}px ${blur}px ${color}`;
  }, [preset, x, y, blur, color]);

  const css = `text-shadow: ${shadow};`;

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-xl p-10 text-center overflow-hidden">
        <div className="text-4xl sm:text-5xl font-black tracking-tight text-[var(--text-primary)]" style={{ textShadow: shadow }}>
          {text}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['brutal', 'Hard / Brutal'],
            ['soft', 'Soft'],
            ['3d', '3D Extrude'],
            ['neon', 'Neon Glow'],
          ] as const
        ).map(([id, lbl]) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setPreset(id);
              if (id === 'soft') { setX(0); setY(6); setBlur(16); }
              if (id === 'brutal') { setX(3); setY(4); setBlur(0); }
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${preset === id ? 'hw-primary' : 'glass-pill'}`}
          >
            {lbl}
          </button>
        ))}
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed rounded-md px-3 py-1.5 text-xs w-40" />
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        <button type="button" onClick={() => void copy(css, 'ts')} className="glass-pill ml-auto rounded-md px-3 py-1.5 text-xs font-semibold">
          {copiedKey === 'ts' ? 'Copied' : 'Copy CSS'}
        </button>
      </div>
      {preset !== '3d' && preset !== 'neon' && (
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>X: {x}px</span><input type="range" min={-20} max={20} value={x} onChange={(e) => setX(Number(e.target.value))} className="w-full" /></label>
          <label className="space-y-1"><span>Y: {y}px</span><input type="range" min={-20} max={20} value={y} onChange={(e) => setY(Number(e.target.value))} className="w-full" /></label>
          <label className="space-y-1"><span>Blur: {blur}px</span><input type="range" min={0} max={40} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" /></label>
        </div>
      )}
      <pre className="glass-recessed rounded-lg p-3 font-mono text-xs">{css}</pre>
    </div>
  );
};

export const GlassmorphismGeneratorTool: React.FC = () => {
  const [blur, setBlur] = useState(14);
  const [opacity, setOpacity] = useState(0.24);
  const [borderOp, setBorderOp] = useState(0.35);
  const [radius, setRadius] = useState(16);
  const [tint, setTint] = useState('#ffffff');
  const { copiedKey, copy } = useCopyFlag();

  const [r, g, b] = hexToRgbTuple(tint);
  const css = `background: rgba(${r}, ${g}, ${b}, ${opacity});\nbackdrop-filter: blur(${blur}px);\n-webkit-backdrop-filter: blur(${blur}px);\nborder-radius: ${radius}px;\nborder: 1px solid rgba(255, 255, 255, ${borderOp});`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div
        className="md:col-span-6 rounded-xl h-72 flex items-center justify-center p-8"
        style={{ background: 'linear-gradient(135deg, #eb5219 0%, #7c3aed 55%, #0ea5e9 100%)' }}
      >
        <div
          className="w-60 p-5 text-white shadow-xl"
          style={{
            background: `rgba(${r}, ${g}, ${b}, ${opacity})`,
            backdropFilter: `blur(${blur}px)`,
            WebkitBackdropFilter: `blur(${blur}px)`,
            borderRadius: `${radius}px`,
            border: `1px solid rgba(255, 255, 255, ${borderOp})`,
          }}
        >
          <div className="text-sm font-bold">Frosted Glass Card</div>
          <p className="mt-1 text-xs opacity-90">Backdrop blur {blur}px · {Math.round(opacity * 100)}% fill</p>
        </div>
      </div>
      <div className="md:col-span-6 space-y-3">
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Blur</span><span className="font-mono">{blur}px</span></div>
          <input type="range" min={0} max={40} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Transparency</span><span className="font-mono">{opacity}</span></div>
          <input type="range" min={0.05} max={0.85} step={0.01} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Border Opacity</span><span className="font-mono">{borderOp}</span></div>
          <input type="range" min={0} max={1} step={0.05} value={borderOp} onChange={(e) => setBorderOp(Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Radius</span><span className="font-mono">{radius}px</span></div>
          <input type="range" min={0} max={36} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" />
        </label>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs"><span>Tint</span><input type="color" value={tint} onChange={(e) => setTint(e.target.value)} /></label>
          <button type="button" onClick={() => void copy(css, 'gl')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'gl' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] whitespace-pre-wrap">{css}</pre>
      </div>
    </div>
  );
};

export const NeumorphismGeneratorTool: React.FC = () => {
  const [surface, setSurface] = useState('#e4e2dc');
  const [shape, setShape] = useState<'flat' | 'concave' | 'convex' | 'pressed'>('flat');
  const [dist, setDist] = useState(10);
  const [blur, setBlur] = useState(20);
  const [radius, setRadius] = useState(24);
  const { copiedKey, copy } = useCopyFlag();

  const light = adjustHexBrightness(surface, 24);
  const dark = adjustHexBrightness(surface, -26);
  const bg =
    shape === 'concave'
      ? `linear-gradient(145deg, ${dark}, ${light})`
      : shape === 'convex'
        ? `linear-gradient(145deg, ${light}, ${dark})`
        : surface;
  const inset = shape === 'pressed' ? 'inset ' : '';
  const shadow = `${inset}${dist}px ${dist}px ${blur}px ${dark}, ${inset}-${dist}px -${dist}px ${blur}px ${light}`;
  const css = `border-radius: ${radius}px;\nbackground: ${bg};\nbox-shadow: ${shadow};`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div className="md:col-span-6 rounded-xl h-72 flex items-center justify-center border border-[var(--border-plate)]" style={{ backgroundColor: surface }}>
        <div className="h-36 w-36 flex items-center justify-center font-mono text-xs font-semibold text-[#181817]" style={{ borderRadius: `${radius}px`, background: bg, boxShadow: shadow }}>
          {shape}
        </div>
      </div>
      <div className="md:col-span-6 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['flat', 'concave', 'convex', 'pressed'] as const).map((s) => (
            <button key={s} type="button" onClick={() => setShape(s)} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${shape === s ? 'hw-primary' : 'glass-pill'}`}>
              {s}
            </button>
          ))}
        </div>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Distance</span><span className="font-mono">{dist}px</span></div>
          <input type="range" min={2} max={30} value={dist} onChange={(e) => setDist(Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Blur</span><span className="font-mono">{blur}px</span></div>
          <input type="range" min={4} max={60} value={blur} onChange={(e) => setBlur(Number(e.target.value))} className="w-full" />
        </label>
        <label className="block text-xs space-y-1">
          <div className="flex justify-between"><span>Radius</span><span className="font-mono">{radius}px</span></div>
          <input type="range" min={0} max={72} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" />
        </label>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs"><span>Surface</span><input type="color" value={surface} onChange={(e) => setSurface(e.target.value)} /></label>
          <button type="button" onClick={() => void copy(css, 'neu')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'neu' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] whitespace-pre-wrap">{css}</pre>
      </div>
    </div>
  );
};

export const NeoBrutalismGeneratorTool: React.FC = () => {
  const [fill, setFill] = useState('#FFE55C');
  const [borderColor, setBorderColor] = useState('#181817');
  const [borderWidth, setBorderWidth] = useState(3);
  const [offset, setOffset] = useState(6);
  const [radius, setRadius] = useState(8);
  const { copiedKey, copy } = useCopyFlag();

  const css = `background: ${fill};\nborder: ${borderWidth}px solid ${borderColor};\nborder-radius: ${radius}px;\nbox-shadow: ${offset}px ${offset}px 0px ${borderColor};`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div className="md:col-span-6 glass-recessed rounded-xl h-64 flex items-center justify-center p-6">
        <button
          type="button"
          className="px-6 py-4 font-bold text-sm text-[#181817] transition-transform active:translate-x-1 active:translate-y-1"
          style={{
            backgroundColor: fill,
            border: `${borderWidth}px solid ${borderColor}`,
            borderRadius: `${radius}px`,
            boxShadow: `${offset}px ${offset}px 0px ${borderColor}`,
          }}
        >
          Click Neo-Brutal Card
        </button>
      </div>
      <div className="md:col-span-6 space-y-3">
        <div className="flex flex-wrap gap-3 text-xs">
          <label className="flex items-center gap-2"><span>Fill</span><input type="color" value={fill} onChange={(e) => setFill(e.target.value)} /></label>
          <label className="flex items-center gap-2"><span>Border/Shadow</span><input type="color" value={borderColor} onChange={(e) => setBorderColor(e.target.value)} /></label>
        </div>
        <label className="block text-xs space-y-1"><span>Border: {borderWidth}px</span><input type="range" min={1} max={8} value={borderWidth} onChange={(e) => setBorderWidth(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Hard Shadow: {offset}px</span><input type="range" min={2} max={16} value={offset} onChange={(e) => setOffset(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Radius: {radius}px</span><input type="range" min={0} max={24} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
        <div className="flex justify-end">
          <button type="button" onClick={() => void copy(css, 'nb')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'nb' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] whitespace-pre-wrap">{css}</pre>
      </div>
    </div>
  );
};

/* ---------------- 6. CSS BUTTON & CSS NOISE GENERATORS ---------------- */
export const CssButtonGeneratorTool: React.FC = () => {
  const [variant, setVariant] = useState<'solid' | 'outline' | 'soft' | 'brutal'>('solid');
  const [label, setLabel] = useState('Get Started');
  const [bg, setBg] = useState('#eb5219');
  const [padX, setPadX] = useState(20);
  const [padY, setPadY] = useState(10);
  const [radius, setRadius] = useState(8);
  const { copiedKey, copy } = useCopyFlag();

  const [r, g, b] = hexToRgbTuple(bg);
  const styleObj: React.CSSProperties =
    variant === 'solid'
      ? { backgroundColor: bg, color: '#fff', border: 'none' }
      : variant === 'outline'
        ? { backgroundColor: 'transparent', color: bg, border: `2px solid ${bg}` }
        : variant === 'soft'
          ? { backgroundColor: `rgba(${r},${g},${b},0.14)`, color: bg, border: 'none' }
          : { backgroundColor: bg, color: '#fff', border: '2px solid #181817', boxShadow: '4px 4px 0 #181817' };

  const css = `.btn {\n  padding: ${padY}px ${padX}px;\n  border-radius: ${radius}px;\n  font-weight: 600;\n  cursor: pointer;\n  transition: transform 120ms ease, opacity 120ms ease;\n  background: ${styleObj.backgroundColor};\n  color: ${styleObj.color};\n  border: ${styleObj.border};\n${styleObj.boxShadow ? `  box-shadow: ${styleObj.boxShadow};\n` : ''}}\n.btn:hover { opacity: 0.92; transform: translateY(-1px); }`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div className="md:col-span-6 glass-recessed rounded-xl h-64 flex items-center justify-center">
        <button
          type="button"
          className="font-semibold text-sm transition hover:-translate-y-0.5"
          style={{ ...styleObj, padding: `${padY}px ${padX}px`, borderRadius: `${radius}px` }}
        >
          {label}
        </button>
      </div>
      <div className="md:col-span-6 space-y-3">
        <div className="flex flex-wrap gap-1.5">
          {(['solid', 'outline', 'soft', 'brutal'] as const).map((v) => (
            <button key={v} type="button" onClick={() => setVariant(v)} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${variant === v ? 'hw-primary' : 'glass-pill'}`}>
              {v}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} className="glass-recessed flex-1 rounded-md px-3 py-1.5 text-xs" />
          <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
        </div>
        <label className="block text-xs space-y-1"><span>Padding X: {padX}px</span><input type="range" min={8} max={44} value={padX} onChange={(e) => setPadX(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Padding Y: {padY}px</span><input type="range" min={4} max={24} value={padY} onChange={(e) => setPadY(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Radius: {radius}px</span><input type="range" min={0} max={32} value={radius} onChange={(e) => setRadius(Number(e.target.value))} className="w-full" /></label>
        <div className="flex justify-end">
          <button type="button" onClick={() => void copy(css, 'btn')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'btn' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] whitespace-pre-wrap">{css}</pre>
      </div>
    </div>
  );
};

export const CssNoiseGeneratorTool: React.FC = () => {
  const [freq, setFreq] = useState(0.75);
  const [octaves, setOctaves] = useState(3);
  const [opacity, setOpacity] = useState(0.22);
  const [baseBg, setBaseBg] = useState('#eb5219');
  const { copiedKey, copy } = useCopyFlag();

  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='${freq}' numOctaves='${octaves}' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(#n)' opacity='${opacity}'/></svg>`;
  const dataUri = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const css = `background-color: ${baseBg};\nbackground-image: ${dataUri};`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
      <div
        className="md:col-span-6 rounded-xl h-64 border border-[var(--border-plate)]"
        style={{ backgroundColor: baseBg, backgroundImage: dataUri }}
      />
      <div className="md:col-span-6 space-y-3">
        <label className="block text-xs space-y-1"><span>Frequency: {freq}</span><input type="range" min={0.2} max={1.5} step={0.05} value={freq} onChange={(e) => setFreq(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Octaves: {octaves}</span><input type="range" min={1} max={6} value={octaves} onChange={(e) => setOctaves(Number(e.target.value))} className="w-full" /></label>
        <label className="block text-xs space-y-1"><span>Grain Opacity: {opacity}</span><input type="range" min={0.05} max={0.6} step={0.01} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full" /></label>
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs"><span>Base Color</span><input type="color" value={baseBg} onChange={(e) => setBaseBg(e.target.value)} /></label>
          <button type="button" onClick={() => void copy(css, 'noise')} className="hw-primary rounded-md px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'noise' ? 'Copied' : 'Copy CSS'}
          </button>
        </div>
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] break-all whitespace-pre-wrap max-h-32 overflow-auto">{css}</pre>
      </div>
    </div>
  );
};
