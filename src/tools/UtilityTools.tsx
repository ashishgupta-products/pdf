import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { RefreshCw, Copy, Check, Download, Printer, Plus, Trash2 } from 'lucide-react';
import { downloadBlob } from './toolUtils';
import { SITE_URL } from '../config/support';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- PASSWORD GENERATOR ---------------- */
export const PasswordGeneratorTool: React.FC = () => {
  const [length, setLength] = useState(20);
  const [upper, setUpper] = useState(true);
  const [lower, setLower] = useState(true);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const generate = () => {
    let pool = '';
    if (upper) pool += 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    if (lower) pool += 'abcdefghijkmnopqrstuvwxyz';
    if (digits) pool += '23456789';
    if (symbols) pool += '!@#$%^&*()-_=+[]{}';
    if (!pool) pool = 'abcdefghijkmnopqrstuvwxyz23456789';

    const bytes = new Uint32Array(length);
    crypto.getRandomValues(bytes);
    let out = '';
    for (let i = 0; i < length; i++) {
      out += pool[bytes[i] % pool.length];
    }
    setPassword(out);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [length, upper, lower, digits, symbols]);

  const entropy = useMemo(() => {
    const size =
      (upper ? 24 : 0) + (lower ? 25 : 0) + (digits ? 8 : 0) + (symbols ? 18 : 0) || 33;
    return Math.round(length * Math.log2(size));
  }, [length, upper, lower, digits, symbols]);

  return (
    <div className="space-y-5">
      <div className="glass-recessed rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="font-mono text-base sm:text-lg font-bold tracking-wide text-[var(--text-primary)] break-all">
          {password}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={generate}
            className="glass-pill flex h-10 w-10 items-center justify-center rounded-full"
            aria-label="Regenerate password"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(password);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="glass-recessed rounded-3xl p-5 space-y-4">
        <label className="block space-y-1">
          <div className="flex justify-between text-xs">
            <span className="font-semibold text-[var(--text-secondary)]">Length</span>
            <span className="tabular-nums font-semibold text-[var(--text-primary)]">
              {length} chars · ~{entropy} bits entropy
            </span>
          </div>
          <input
            id="password-length"
            name="password-length"
            type="range"
            min={8}
            max={64}
            value={length}
            onChange={(e) => setLength(Number(e.target.value))}
            className="w-full accent-blue-500"
          />
        </label>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: 'Uppercase', val: upper, set: setUpper },
            { label: 'Lowercase', val: lower, set: setLower },
            { label: 'Numbers', val: digits, set: setDigits },
            { label: 'Symbols', val: symbols, set: setSymbols },
          ].map((opt) => (
            <button
              key={opt.label}
              type="button"
              onClick={() => opt.set(!opt.val)}
              className={`rounded-2xl py-2.5 px-3 text-xs font-semibold border transition ${
                opt.val
                  ? 'bg-blue-500/15 border-blue-500/35 text-blue-700 dark:text-blue-200'
                  : 'glass-pill border-[var(--edge-strong)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ---------------- UNIT CONVERTER ---------------- */
const UNIT_GROUPS: Record<string, Record<string, number>> = {
  Length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, mi: 1609.344, yd: 0.9144, ft: 0.3048, in: 0.0254 },
  Weight: { kg: 1, g: 0.001, mg: 1e-6, lb: 0.45359237, oz: 0.0283495 },
  Data: { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 },
  Speed: { 'm/s': 1, 'km/h': 1 / 3.6, mph: 0.44704, knot: 0.514444 },
  Time: { s: 1, ms: 0.001, min: 60, hr: 3600, day: 86400 },
  Temperature: { '°C': 1, '°F': 1, K: 1 },
};

export const UnitConverterTool: React.FC = () => {
  const [group, setGroup] = useState<string>('Length');
  const [value, setValue] = useState<string>('10');
  const units = Object.keys(UNIT_GROUPS[group]);
  const [fromUnit, setFromUnit] = useState<string>('km');
  const [toUnit, setToUnit] = useState<string>('mi');

  useEffect(() => {
    const keys = Object.keys(UNIT_GROUPS[group]);
    setFromUnit(keys[0]);
    setToUnit(keys[1] ?? keys[0]);
  }, [group]);

  const num = parseFloat(value);
  const convertTemperature = (val: number, from: string, to: string): number => {
    if (from === to) return val;
    const celsius = from === '°C' ? val : from === '°F' ? (val - 32) * (5 / 9) : val - 273.15;
    return to === '°C' ? celsius : to === '°F' ? celsius * (9 / 5) + 32 : celsius + 273.15;
  };
  const converted =
    Number.isNaN(num)
      ? 0
      : group === 'Temperature'
        ? convertTemperature(num, fromUnit, toUnit)
        : UNIT_GROUPS[group][fromUnit] && UNIT_GROUPS[group][toUnit]
          ? (num * UNIT_GROUPS[group][fromUnit]) / UNIT_GROUPS[group][toUnit]
          : 0;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {Object.keys(UNIT_GROUPS).map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGroup(g)}
            className={`rounded-full px-4 py-2 text-xs font-semibold transition ${
              group === g
                ? 'hw-primary'
                : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="glass-recessed rounded-3xl p-4 space-y-2">
          <span className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">From</span>
          <div className="flex gap-2">
            <input
              type="number"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              className="glass-pill flex-1 rounded-2xl px-3.5 py-2.5 text-sm font-bold bg-transparent focus:outline-none"
            />
            <select
              value={fromUnit}
              onChange={(e) => setFromUnit(e.target.value)}
              className="glass-pill rounded-2xl px-3 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            >
              {units.map((u) => (
                <option key={u} value={u} className="bg-white dark:bg-slate-900">
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="glass-recessed rounded-3xl p-4 space-y-2">
          <span className="text-[11px] font-semibold uppercase text-[var(--text-muted)]">To</span>
          <div className="flex gap-2">
            <div className="glass-pill flex-1 rounded-2xl px-3.5 py-2.5 text-sm font-bold tabular-nums text-[var(--text-primary)]">
              {Number.isNaN(num) ? '—' : Number(converted.toPrecision(8)).toString()}
            </div>
            <select
              value={toUnit}
              onChange={(e) => setToUnit(e.target.value)}
              className="glass-pill rounded-2xl px-3 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            >
              {units.map((u) => (
                <option key={u} value={u} className="bg-white dark:bg-slate-900">
                  {u}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- WORD COUNTER ---------------- */
export const WordCounterTool: React.FC<{ initialPayload?: DroppedPayload }> = ({
  initialPayload,
}) => {
  const [text, setText] = useState(
    'Jellykit Workbench combines fast local compute, clean layout, and crisp typography so every tool feels calm and instantaneous right inside your browser.'
  );

  useEffect(() => {
    if (initialPayload?.text) setText(initialPayload.text);
  }, [initialPayload?.text]);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const sentences = text.trim() ? text.split(/[.!?]+/).filter((s) => s.trim()).length : 0;
  const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).filter((p) => p.trim()).length : 0;
  const readMins = Math.max(1, Math.ceil(words / 220));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {[
          { label: words === 1 ? 'Word' : 'Words', value: words },
          { label: chars === 1 ? 'Character' : 'Characters', value: chars },
          { label: charsNoSpace === 1 ? 'Char (No Spaces)' : 'No Spaces', value: charsNoSpace },
          { label: sentences === 1 ? 'Sentence' : 'Sentences', value: sentences },
          { label: paragraphs === 1 ? 'Paragraph' : 'Paragraphs', value: paragraphs },
          { label: 'Read Time', value: words === 0 ? '0 min' : `${readMins} min` },
        ].map((stat) => (
          <div key={stat.label} className="glass-recessed rounded-2xl p-3 text-center">
            <div className="text-lg font-bold tabular-nums text-[var(--text-primary)]">
              {stat.value}
            </div>
            <div className="text-[11px] text-[var(--text-muted)]">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setText((t) => t.toUpperCase())}
          className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold"
        >
          UPPERCASE
        </button>
        <button
          type="button"
          onClick={() => setText((t) => t.toLowerCase())}
          className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold"
        >
          lowercase
        </button>
        <button
          type="button"
          onClick={() =>
            setText((t) => t.replace(/\b\w/g, (c) => c.toUpperCase()))
          }
          className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold"
        >
          Title Case
        </button>
        <button
          type="button"
          onClick={() => setText('')}
          className="glass-pill rounded-full px-3.5 py-1.5 text-xs font-semibold text-rose-500"
        >
          Clear
        </button>
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={9}
        placeholder="Type or paste text here..."
        className="glass-recessed w-full rounded-3xl p-4 text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
};

/* ---------------- QR CODE GENERATOR ---------------- */
export const QrCodeTool: React.FC<{ initialPayload?: DroppedPayload }> = ({
  initialPayload,
}) => {
  const [content, setContent] = useState(`${SITE_URL}/`);
  const [fg, setFg] = useState('#111318');
  const [bg, setBg] = useState('#ffffff');
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (initialPayload?.text) setContent(initialPayload.text);
  }, [initialPayload?.text]);

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(content || ' ', {
      width: 320,
      margin: 2,
      color: { dark: fg, light: bg },
    }).then((url) => {
      if (active) setDataUrl(url);
    });
    return () => {
      active = false;
    };
  }, [content, fg, bg]);

  const downloadSvg = async () => {
    const svg = await QRCode.toString(content || ' ', {
      type: 'svg',
      color: { dark: fg, light: bg },
    });
    downloadBlob(new Blob([svg], { type: 'image/svg+xml' }), 'jellykit-qr.svg');
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
      <div className="md:col-span-7 space-y-4">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            URL, Text, or Wi-Fi payload
          </span>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            rows={4}
            className="glass-recessed w-full rounded-2xl p-3.5 text-sm text-[var(--text-primary)] focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="glass-recessed rounded-2xl p-3 flex items-center justify-between">
            <span className="text-xs font-semibold">Foreground</span>
            <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
          </label>
          <label className="glass-recessed rounded-2xl p-3 flex items-center justify-between">
            <span className="text-xs font-semibold">Background</span>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          </label>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              const a = document.createElement('a');
              a.href = dataUrl;
              a.download = 'jellykit-qr.png';
              a.click();
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </button>
          <button
            type="button"
            onClick={() => void downloadSvg()}
            className="glass-pill rounded-full px-4 py-2 text-xs font-semibold"
          >
            Download SVG
          </button>
        </div>
      </div>

      <div className="md:col-span-5 glass-recessed rounded-3xl p-6 flex items-center justify-center">
        {dataUrl && (
          <img
            src={dataUrl}
            alt="Generated QR code"
            className="h-56 w-56 rounded-2xl shadow-md"
          />
        )}
      </div>
    </div>
  );
};

/* ---------------- COLOR & GRADIENT STUDIO ---------------- */
function hexToRgb(hex: string) {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function rgbToHsl(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }
  return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

function rgbToHsv(r: number, g: number, b: number) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
    else if (max === gn) h = ((bn - rn) / d + 2) / 6;
    else h = ((rn - gn) / d + 4) / 6;
  }
  const s = max === 0 ? 0 : d / max;
  return { h: Math.round(h * 360), s: Math.round(s * 100), v: Math.round(max * 100) };
}

function relativeLuminance(r: number, g: number, b: number) {
  const [rs, gs, bs] = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
}

function contrastRatio(lumA: number, lumB: number) {
  const [bright, dark] = lumA > lumB ? [lumA, lumB] : [lumB, lumA];
  return (bright + 0.05) / (dark + 0.05);
}

export const ColorPickerTool: React.FC<{ initialPayload?: DroppedPayload }> = ({
  initialPayload,
}) => {
  const [c1, setC1] = useState('#007AFF');
  const [c1Draft, setC1Draft] = useState('#007AFF');
  const [c2, setC2] = useState('#5E5CE6');
  const [angle, setAngle] = useState(135);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialPayload?.text && /^#[0-9a-fA-F]{3,6}$/.test(initialPayload.text.trim())) {
      const next = initialPayload.text.trim().toUpperCase();
      setC1(next);
      setC1Draft(next);
    }
  }, [initialPayload?.text]);

  const rgb = hexToRgb(c1);
  const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
  const hsv = rgbToHsv(rgb.r, rgb.g, rgb.b);
  const lum = relativeLuminance(rgb.r, rgb.g, rgb.b);
  const onWhite = contrastRatio(lum, 1);
  const onDark = contrastRatio(lum, relativeLuminance(17, 19, 24));
  const css = `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 100%)`;

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
      <div
        className="md:col-span-5 rounded-2xl min-h-[240px] shadow-inner border border-black/10 dark:border-white/25 flex items-end p-5"
        style={{ background: c1 }}
      >
        <div className="glass-panel rounded-xl px-3.5 py-2 text-xs font-mono font-semibold text-[var(--text-primary)]">
          {c1.toUpperCase()} · rgb({rgb.r}, {rgb.g}, {rgb.b})
        </div>
      </div>

      <div className="md:col-span-7 space-y-4">
        <div className="glass-recessed rounded-xl p-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[11px] text-[var(--text-muted)]">Selected Color (HEX)</div>
            <input
              aria-label="Selected Hex Color"
              type="text"
              value={c1Draft}
              onChange={(e) => {
                const raw = e.target.value;
                setC1Draft(raw);
                const norm = raw.trim().startsWith('#') ? raw.trim() : `#${raw.trim()}`;
                if (/^#[0-9a-fA-F]{6}$/.test(norm)) setC1(norm.toUpperCase());
              }}
              onBlur={() => setC1Draft(c1.toUpperCase())}
              className="w-24 bg-transparent font-mono text-sm font-bold focus:outline-none"
            />
          </div>
          <input
            id="color-start"
            name="color-start"
            aria-label="Pick Color Swatch"
            type="color"
            value={c1}
            onChange={(e) => {
              const v = e.target.value.toUpperCase();
              setC1(v);
              setC1Draft(v);
            }}
            className="h-10 w-14 cursor-pointer rounded border border-black/15 dark:border-white/30 bg-transparent p-0.5"
          />
        </div>

        <div className="glass-recessed rounded-xl p-3.5 font-mono text-xs space-y-1.5">
          {[
            ['HEX', c1.toUpperCase()],
            ['RGB', `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`],
            ['HSL', `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`],
            ['HSV', `hsv(${hsv.h}, ${hsv.s}%, ${hsv.v}%)`],
          ].map(([lbl, val]) => (
            <div key={lbl} className="flex items-center justify-between">
              <span>{lbl}: {val}</span>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(val)}
                className="text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                Copy
              </button>
            </div>
          ))}
          <div className="pt-1 border-t border-black/8 dark:border-white/10 flex flex-wrap gap-3 text-[11px]">
            <span>
              WCAG on White: <strong>{onWhite.toFixed(2)}:1</strong>{' '}
              {onWhite >= 4.5 ? '(AA ✓)' : onWhite >= 3 ? '(AA Large)' : '(Low)'}
            </span>
            <span>
              on Dark: <strong>{onDark.toFixed(2)}:1</strong>{' '}
              {onDark >= 4.5 ? '(AA ✓)' : onDark >= 3 ? '(AA Large)' : '(Low)'}
            </span>
          </div>
        </div>

        <details className="glass-recessed rounded-xl p-3.5 space-y-3">
          <summary className="cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
            Optional 2-Stop Gradient Mix (for full stops, use Gradient Generator)
          </summary>
          <div className="space-y-3 pt-2">
            <div
              className="h-16 w-full rounded-lg border border-black/10 dark:border-white/25"
              style={{ background: css }}
            />
            <div className="grid grid-cols-2 gap-3">
              <div className="glass-panel rounded-lg p-2.5 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[10px] text-[var(--text-muted)]">Second Stop</div>
                  <div className="font-mono text-xs font-bold">{c2.toUpperCase()}</div>
                </div>
                <input
                  id="color-end"
                  name="color-end"
                  aria-label="Gradient second stop color"
                  type="color"
                  value={c2}
                  onChange={(e) => setC2(e.target.value)}
                />
              </div>
              <label className="glass-panel rounded-lg p-2.5 space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-semibold">Angle</span>
                  <span className="tabular-nums">{angle}°</span>
                </div>
                <input
                  id="color-angle"
                  name="color-angle"
                  type="range"
                  min={0}
                  max={360}
                  value={angle}
                  onChange={(e) => setAngle(Number(e.target.value))}
                  className="w-full accent-blue-500"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(`background: ${css};`);
                setCopied(true);
                setTimeout(() => setCopied(false), 1400);
              }}
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold text-[var(--text-primary)]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'CSS Copied' : 'Copy Gradient CSS'}
            </button>
          </div>
        </details>
      </div>
    </div>
  );
};

/* ---------------- INVOICE GENERATOR ---------------- */
const CURRENCY_LOCALES: Record<string, string> = {
  USD: 'en-US',
  INR: 'en-IN',
  EUR: 'de-DE',
  GBP: 'en-GB',
};

export const InvoiceGeneratorTool: React.FC = () => {
  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const defaultDueIso = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  }, []);

  const [invoiceNumber, setInvoiceNumber] = useState('INV-1001');
  const [dueDate, setDueDate] = useState(defaultDueIso);
  const [currency, setCurrency] = useState<'USD' | 'INR' | 'EUR' | 'GBP'>('USD');
  const [from, setFrom] = useState('Studio North');
  const [to, setTo] = useState('Acme Corp');
  const [taxPct, setTaxPct] = useState(10);
  const [discountMode, setDiscountMode] = useState<'percent' | 'flat'>('percent');
  const [discountValue, setDiscountValue] = useState(0);
  const [notes, setNotes] = useState('Payment due within 14 days via bank transfer or card.');
  const [items, setItems] = useState([
    { desc: 'Design System & Web Interface Audit', qty: 1, rate: 1200 },
    { desc: 'Client-side Tool Engineering', qty: 2, rate: 450 },
  ]);

  const formatMoney = (amount: number) =>
    new Intl.NumberFormat(CURRENCY_LOCALES[currency] ?? 'en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);

  const subtotal = items.reduce((sum, i) => sum + i.qty * i.rate, 0);
  const rawDiscount =
    discountMode === 'percent' ? (subtotal * discountValue) / 100 : discountValue;
  const discountAmount = Math.min(subtotal, Math.max(0, rawDiscount));
  const taxable = Math.max(0, subtotal - discountAmount);
  const tax = (taxable * taxPct) / 100;
  const total = taxable + tax;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 no-print">
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">From</span>
          <input
            type="text"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold focus:outline-none"
          />
        </label>
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Bill To</span>
          <input
            type="text"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="w-full bg-transparent text-xs font-semibold focus:outline-none"
          />
        </label>
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Invoice #</span>
          <input
            type="text"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            className="w-full bg-transparent font-mono text-xs font-semibold focus:outline-none"
          />
        </label>
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Due Date</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="w-full bg-transparent font-mono text-xs font-semibold focus:outline-none"
          />
        </label>
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Currency</span>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as 'USD' | 'INR' | 'EUR' | 'GBP')}
            className="w-full bg-transparent font-mono text-xs font-semibold focus:outline-none"
          >
            <option value="USD" className="bg-white dark:bg-slate-900">USD ($)</option>
            <option value="INR" className="bg-white dark:bg-slate-900">INR (₹)</option>
            <option value="EUR" className="bg-white dark:bg-slate-900">EUR (€)</option>
            <option value="GBP" className="bg-white dark:bg-slate-900">GBP (£)</option>
          </select>
        </label>
        <label className="glass-recessed rounded-2xl p-3 space-y-1">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Tax (%)</span>
          <input
            type="number"
            min={0}
            value={taxPct}
            onChange={(e) => setTaxPct(Math.max(0, Number(e.target.value)))}
            className="w-full bg-transparent text-xs font-semibold focus:outline-none"
          />
        </label>
        <div className="glass-recessed rounded-2xl p-3 space-y-1 sm:col-span-2">
          <span className="text-[11px] font-semibold text-[var(--text-muted)]">Discount</span>
          <div className="flex items-center gap-2">
            <select
              value={discountMode}
              onChange={(e) => setDiscountMode(e.target.value as 'percent' | 'flat')}
              className="glass-pill rounded-lg px-2 py-1 text-xs font-semibold bg-transparent focus:outline-none"
            >
              <option value="percent" className="bg-white dark:bg-slate-900">% Percent</option>
              <option value="flat" className="bg-white dark:bg-slate-900">Flat ({currency})</option>
            </select>
            <input
              type="number"
              min={0}
              value={discountValue}
              onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
              className="w-full bg-transparent text-xs font-semibold focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="glass-recessed rounded-3xl p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/8 dark:border-white/10 pb-3">
          <div>
            <div className="text-lg font-bold text-[var(--text-primary)]">INVOICE</div>
            <div className="text-xs font-mono text-[var(--text-muted)]">{invoiceNumber}</div>
            <div className="mt-1 text-xs text-[var(--text-secondary)]">
              {from} → {to}
            </div>
          </div>
          <div className="text-right text-xs text-[var(--text-muted)] space-y-0.5 font-mono">
            <div>Issued: {todayIso}</div>
            <div>Due: {dueDate}</div>
          </div>
        </div>

        <div className="space-y-2">
          <div className="grid grid-cols-12 gap-2 px-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            <div className="col-span-5">Description</div>
            <div className="col-span-2 text-center">Qty</div>
            <div className="col-span-2 text-right">Unit Price</div>
            <div className="col-span-2 text-right">Amount</div>
            <div className="col-span-1 no-print" />
          </div>
          {items.map((item, idx) => (
            <div key={idx} className="grid grid-cols-12 gap-2 items-center text-xs">
              <input
                type="text"
                value={item.desc}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) => (i === idx ? { ...it, desc: e.target.value } : it))
                  )
                }
                className="col-span-5 glass-pill rounded-xl px-3 py-2 bg-transparent focus:outline-none"
              />
              <input
                type="number"
                min={1}
                value={item.qty}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, qty: Math.max(1, Number(e.target.value)) } : it
                    )
                  )
                }
                className="col-span-2 glass-pill rounded-xl px-2 py-2 bg-transparent text-center focus:outline-none"
              />
              <input
                type="number"
                min={0}
                value={item.rate}
                onChange={(e) =>
                  setItems((prev) =>
                    prev.map((it, i) =>
                      i === idx ? { ...it, rate: Math.max(0, Number(e.target.value)) } : it
                    )
                  )
                }
                className="col-span-2 glass-pill rounded-xl px-2 py-2 bg-transparent text-right focus:outline-none"
              />
              <div className="col-span-2 text-right font-mono font-semibold tabular-nums text-[var(--text-primary)] pr-1">
                {formatMoney(item.qty * item.rate)}
              </div>
              <button
                type="button"
                onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                className="col-span-1 flex justify-center text-rose-500 no-print"
                aria-label="Remove item"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 pt-3 border-t border-black/8 dark:border-white/10">
          <div className="space-y-2 flex-1 min-w-[220px]">
            <button
              type="button"
              onClick={() =>
                setItems((prev) => [...prev, { desc: 'New line item', qty: 1, rate: 100 }])
              }
              className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold no-print"
            >
              <Plus className="h-3.5 w-3.5" />
              Add item
            </button>
            <div className="space-y-1">
              <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)]">
                Notes / Payment Terms
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="glass-pill w-full rounded-xl px-3 py-2 text-xs bg-transparent focus:outline-none"
              />
            </div>
          </div>

          <div className="text-right text-xs space-y-1 font-mono tabular-nums">
            <div className="text-[var(--text-muted)]">Subtotal: {formatMoney(subtotal)}</div>
            {discountAmount > 0 && (
              <div className="text-emerald-600 dark:text-emerald-400">
                Discount ({discountMode === 'percent' ? `${discountValue}%` : 'flat'}): −{formatMoney(discountAmount)}
              </div>
            )}
            <div className="text-[var(--text-muted)]">
              Tax ({taxPct}%): {formatMoney(tax)}
            </div>
            <div className="text-base font-bold text-[var(--text-primary)] pt-1 border-t border-black/8 dark:border-white/10">
              Total: {formatMoney(total)}
            </div>
          </div>
        </div>
      </div>

      <button
        type="button"
        onClick={() => window.print()}
        className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold no-print"
      >
        <Printer className="h-3.5 w-3.5" />
        Print / Save PDF
      </button>
    </div>
  );
};


/* ---------------- UPSIDE DOWN TEXT ---------------- */
const UPSIDE_DOWN_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ',
  j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ',
  s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: 'ᗺ', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I',
  J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ',
  S: 'S', T: '┴', U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '0': '0', '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6',
  '.': '˙', ',': '\'', "'": ',', '"': '„', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[',
  '{': '}', '}': '{', '<': '>', '>': '<', '&': '⅋', '_': '‾',
};

export const UpsideDownTextTool: React.FC<{ initialPayload?: DroppedPayload }> = ({
  initialPayload,
}) => {
  const [input, setInput] = useState('Hello Jellykit! Everything runs locally.');
  const [reverseOrder, setReverseOrder] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialPayload?.text) setInput(initialPayload.text);
  }, [initialPayload?.text]);

  const flipped = useMemo(() => {
    const mapped = Array.from(input).map((ch) => UPSIDE_DOWN_MAP[ch] ?? ch);
    return (reverseOrder ? mapped.reverse() : mapped).join('');
  }, [input, reverseOrder]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="inline-flex items-center gap-2 text-xs font-medium cursor-pointer">
          <input
            type="checkbox"
            checked={reverseOrder}
            onChange={(e) => setReverseOrder(e.target.checked)}
          />
          Reverse character order (true 180° flip)
        </label>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(flipped);
            setCopied(true);
            setTimeout(() => setCopied(false), 1200);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy Flipped Text'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          id="upside-down-input"
          name="upside-down-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={7}
          placeholder="Type text to flip upside down..."
          className="glass-recessed rounded-md p-4 text-sm focus:outline-none"
        />
        <textarea
          id="upside-down-output"
          name="upside-down-output"
          readOnly
          value={flipped}
          rows={7}
          className="glass-recessed rounded-md p-4 text-sm focus:outline-none"
        />
      </div>
    </div>
  );
};
