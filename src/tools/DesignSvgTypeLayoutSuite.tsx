import React, { useState, useMemo } from 'react';
import { Copy, Check, Download, ShieldCheck, AlertTriangle } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 140" width="240" height="140">
  <!-- Sample Jellykit SVG -->
  <rect x="12" y="12" width="216" height="116" rx="18" fill="#181817" />
  <circle cx="72" cy="70" r="30" fill="#eb5219" />
  <rect x="122" y="42" width="76" height="56" rx="10" fill="#f3f2ee" />
  <path d="M138 70h44" stroke="#181817" stroke-width="6" stroke-linecap="round" />
</svg>`;

function inspectAndSanitizeSvg(raw: string) {
  const doc = new DOMParser().parseFromString(raw, 'image/svg+xml');
  const parserErr = doc.querySelector('parsererror');
  if (parserErr || doc.documentElement.tagName.toLowerCase() !== 'svg') {
    return { ok: false as const, error: 'Invalid SVG XML markup.' };
  }
  const svg = doc.documentElement;
  const risks: string[] = [];
  if (svg.querySelectorAll('script').length > 0) risks.push('Contains <script> tag');
  if (svg.querySelectorAll('foreignObject').length > 0) risks.push('Contains <foreignObject>');

  const tagCounts: Record<string, number> = {};
  const colors = new Set<string>();
  const allEls = [svg, ...Array.from(svg.querySelectorAll('*'))];

  for (const el of allEls) {
    const tag = el.tagName;
    tagCounts[tag] = (tagCounts[tag] ?? 0) + 1;
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.toLowerCase().startsWith('on')) risks.push(`Inline handler ${attr.name} on <${tag}>`);
      if (/javascript:/i.test(attr.value)) risks.push(`javascript: URI in ${attr.name}`);
      if ((attr.name === 'fill' || attr.name === 'stroke') && attr.value && attr.value !== 'none') {
        colors.add(attr.value);
      }
    }
  }

  // Produce sanitized copy for safe <img> preview
  const cleanDoc = new DOMParser().parseFromString(raw, 'image/svg+xml');
  const cleanRoot = cleanDoc.documentElement;
  cleanRoot.querySelectorAll('script, foreignObject').forEach((n) => n.remove());
  for (const el of [cleanRoot, ...Array.from(cleanRoot.querySelectorAll('*'))]) {
    for (const attr of Array.from(el.attributes)) {
      if (attr.name.toLowerCase().startsWith('on') || /javascript:/i.test(attr.value)) {
        el.removeAttribute(attr.name);
      }
    }
  }
  const sanitized = new XMLSerializer().serializeToString(cleanRoot);
  const viewBox = svg.getAttribute('viewBox') ?? 'Not specified';
  const width = svg.getAttribute('width') ?? 'auto';
  const height = svg.getAttribute('height') ?? 'auto';

  return {
    ok: true as const,
    sanitized,
    viewBox,
    width,
    height,
    elementCount: allEls.length,
    tagCounts,
    colors: Array.from(colors),
    risks: Array.from(new Set(risks)),
  };
}

/* ---------------- 1. SVG VIEWER / OPTIMIZER / INSPECTOR ---------------- */
export const SvgToolsSuite: React.FC<{ mode: 'viewer' | 'optimizer' | 'inspector' }> = ({ mode }) => {
  const [svgInput, setSvgInput] = useState(SAMPLE_SVG);
  const [backdrop, setBackdrop] = useState<'checker' | 'light' | 'dark'>('checker');
  const [zoom, setZoom] = useState(100);
  const [stripMeta, setStripMeta] = useState(true);
  const [collapseWs, setCollapseWs] = useState(true);
  const [roundDecimals, setRoundDecimals] = useState(true);
  const { copiedKey, copy } = useCopyFlag();

  const parsed = useMemo(() => inspectAndSanitizeSvg(svgInput), [svgInput]);

  const optimized = useMemo(() => {
    let out = svgInput;
    if (stripMeta) {
      out = out
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/<metadata[\s\S]*?<\/metadata>/gi, '')
        .replace(/\s+(?:xmlns:)?(?:inkscape|sodipodi|sketch):[a-zA-Z0-9_-]+="[^"]*"/g, '');
    }
    if (roundDecimals) {
      out = out.replace(/(\d+\.\d{3,})/g, (m) => Number(m).toFixed(2).replace(/\.?0+$/, ''));
    }
    if (collapseWs) {
      out = out.replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
    }
    return out;
  }, [svgInput, stripMeta, collapseWs, roundDecimals]);

  const previewDataUrl = useMemo(() => {
    if (!parsed.ok) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(mode === 'optimizer' ? optimized : parsed.sanitized)}`;
  }, [parsed, mode, optimized]);

  const origBytes = new TextEncoder().encode(svgInput).length;
  const optBytes = new TextEncoder().encode(optimized).length;
  const savedPct = origBytes > 0 ? Math.max(0, Math.round(((origBytes - optBytes) / origBytes) * 100)) : 0;

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Drop an .svg file to load"
        hint="Or paste/edit SVG markup below — scripts are stripped from preview"
        accept=".svg,image/svg+xml"
        onFiles={(f) => {
          if (f[0]) void f[0].text().then(setSvgInput);
        }}
      />

      {mode === 'optimizer' && (
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Strip Comments & Metadata', val: stripMeta, set: setStripMeta },
            { label: 'Collapse Whitespace', val: collapseWs, set: setCollapseWs },
            { label: 'Round Decimals (2dp)', val: roundDecimals, set: setRoundDecimals },
          ].map((o) => (
            <button
              key={o.label}
              type="button"
              onClick={() => o.set(!o.val)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${o.val ? 'hw-primary' : 'glass-pill'}`}
            >
              {o.label}
            </button>
          ))}
          <span className="ml-auto font-mono text-xs text-[var(--led-green)] font-bold">
            {origBytes} B → {optBytes} B (-{savedPct}%)
          </span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {mode === 'optimizer' ? 'Source SVG' : 'SVG Markup'}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void copy(mode === 'optimizer' ? optimized : svgInput, 'svg')}
                className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
              >
                {copiedKey === 'svg' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                Copy SVG
              </button>
              <button
                type="button"
                onClick={() =>
                  downloadBlob(
                    new Blob([mode === 'optimizer' ? optimized : svgInput], { type: 'image/svg+xml' }),
                    mode === 'optimizer' ? 'optimized.svg' : 'graphic.svg'
                  )
                }
                className="hw-primary inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
              >
                <Download className="h-3 w-3" /> Download
              </button>
            </div>
          </div>
          <textarea
            rows={10}
            value={svgInput}
            onChange={(e) => setSvgInput(e.target.value)}
            className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
        </div>

        <div className="lg:col-span-6 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {(['checker', 'light', 'dark'] as const).map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBackdrop(b)}
                  className={`rounded px-2.5 py-1 text-[11px] font-semibold capitalize ${backdrop === b ? 'hw-primary' : 'glass-pill'}`}
                >
                  {b}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span className="font-mono">{zoom}%</span>
              <input type="range" min={50} max={250} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} className="w-24" />
            </label>
          </div>
          <div
            className="h-[246px] rounded-lg border border-[var(--border-plate)] flex items-center justify-center overflow-auto p-4"
            style={
              backdrop === 'dark'
                ? { backgroundColor: '#181817' }
                : backdrop === 'light'
                  ? { backgroundColor: '#ffffff' }
                  : {
                      backgroundImage:
                        'linear-gradient(45deg, #ccc 25%, transparent 25%), linear-gradient(-45deg, #ccc 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #ccc 75%), linear-gradient(-45deg, transparent 75%, #ccc 75%)',
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                      backgroundColor: '#eee',
                    }
            }
          >
            {parsed.ok ? (
              <img
                src={previewDataUrl}
                alt="SVG Preview"
                style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'center' }}
                className="max-h-full max-w-full transition-transform"
              />
            ) : (
              <span className="font-mono text-xs text-rose-500">{parsed.error}</span>
            )}
          </div>
        </div>
      </div>

      {parsed.ok && mode === 'inspector' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              ['viewBox', parsed.viewBox],
              ['Width × Height', `${parsed.width} × ${parsed.height}`],
              ['Total Elements', String(parsed.elementCount)],
              ['Colors Found', String(parsed.colors.length)],
            ].map(([k, v]) => (
              <div key={k} className="glass-recessed rounded-lg p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                <div className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>

          <div
            className={`rounded-lg px-4 py-3 flex items-center gap-2 text-xs font-semibold ${
              parsed.risks.length === 0
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-amber-500/15 text-amber-800 dark:text-amber-300'
            }`}
          >
            {parsed.risks.length === 0 ? <ShieldCheck className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
            {parsed.risks.length === 0
              ? 'Safety audit passed: no <script>, <foreignObject>, or inline event handlers detected.'
              : `Safety warnings: ${parsed.risks.join('; ')}`}
          </div>

          <div className="glass-recessed rounded-lg p-3.5 flex flex-wrap gap-2">
            {Object.entries(parsed.tagCounts).map(([tag, count]) => (
              <span key={tag} className="glass-pill rounded px-2.5 py-1 font-mono text-xs">
                &lt;{tag}&gt; × {count}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. LOCAL FONT PREVIEW ---------------- */
export const FontInspectorTool: React.FC = () => {
  const [fontName, setFontName] = useState('System UI / Sans-Serif');
  const [loadedFamily, setLoadedFamily] = useState<string>('inherit');
  const [fileInfo, setFileInfo] = useState<string>('Drop a local .ttf, .otf, .woff, or .woff2 file to inspect');
  const [sample, setSample] = useState('The quick brown fox jumps over the lazy dog. 0123456789');
  const [size, setSize] = useState(32);
  const [view, setView] = useState<'waterfall' | 'glyphs' | 'paragraph'>('waterfall');

  const handleFontFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const buf = await f.arrayBuffer();
    const id = `JellykitPreview_${Date.now()}`;
    const face = new FontFace(id, buf);
    await face.load();
    document.fonts.add(face);
    setLoadedFamily(id);
    setFontName(f.name.replace(/\.[^.]+$/, ''));
    setFileInfo(`${f.name} · ${(f.size / 1024).toFixed(1)} KB`);
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Drop a local font file (.ttf, .otf, .woff, .woff2)"
        hint={fileInfo}
        accept=".ttf,.otf,.woff,.woff2"
        onFiles={(f) => void handleFontFile(f)}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="font-mono text-xs font-bold text-[var(--accent)]">{fontName}</div>
        <div className="flex gap-1.5">
          {(['waterfall', 'glyphs', 'paragraph'] as const).map((v) => (
            <button key={v} type="button" onClick={() => setView(v)} className={`rounded-md px-3 py-1.5 text-xs font-semibold capitalize ${view === v ? 'hw-primary' : 'glass-pill'}`}>
              {v}
            </button>
          ))}
        </div>
      </div>

      <input
        type="text"
        value={sample}
        onChange={(e) => setSample(e.target.value)}
        className="glass-recessed w-full rounded-lg px-3.5 py-2.5 text-xs"
      />

      <div className="glass-recessed rounded-lg p-5 space-y-4" style={{ fontFamily: loadedFamily }}>
        {view === 'waterfall' &&
          [14, 18, 24, 32, 44].map((px) => (
            <div key={px} className="border-b border-[var(--hairline)] pb-2 last:border-0">
              <div className="font-mono text-[10px] text-[var(--text-muted)]">{px}px</div>
              <div style={{ fontSize: `${px}px`, lineHeight: 1.25 }}>{sample}</div>
            </div>
          ))}
        {view === 'glyphs' && (
          <div className="space-y-3 text-2xl tracking-wide break-all">
            <div>ABCDEFGHIJKLMNOPQRSTUVWXYZ</div>
            <div>abcdefghijklmnopqrstuvwxyz</div>
            <div>0123456789 !@#$%^&amp;*()-_=+[]{};:'",.&lt;&gt;/?</div>
          </div>
        )}
        {view === 'paragraph' && (
          <div className="space-y-3">
            <label className="flex items-center gap-3 font-sans text-xs">
              <span>Size: {size}px</span>
              <input type="range" min={12} max={64} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-40" />
            </label>
            <p style={{ fontSize: `${size}px`, lineHeight: 1.45 }}>{sample}</p>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 3. TYPE SCALE, FONT PAIRING & SPACING ---------------- */
const TYPE_RATIOS = [
  { name: 'Minor Second', val: 1.067 },
  { name: 'Major Second', val: 1.125 },
  { name: 'Minor Third', val: 1.2 },
  { name: 'Major Third', val: 1.25 },
  { name: 'Perfect Fourth', val: 1.333 },
  { name: 'Augmented Fourth', val: 1.414 },
  { name: 'Perfect Fifth', val: 1.5 },
  { name: 'Golden Ratio', val: 1.618 },
];

export const TypeScaleTool: React.FC = () => {
  const [basePx, setBasePx] = useState(16);
  const [ratio, setRatio] = useState(1.25);
  const { copiedKey, copy } = useCopyFlag();

  const steps = useMemo(
    () => [
      { token: 'xs', exp: -2 },
      { token: 'sm', exp: -1 },
      { token: 'base', exp: 0 },
      { token: 'lg', exp: 1 },
      { token: 'xl', exp: 2 },
      { token: '2xl', exp: 3 },
      { token: '3xl', exp: 4 },
      { token: '4xl', exp: 5 },
    ].map((s) => {
      const px = basePx * ratio ** s.exp;
      return { token: s.token, px: Number(px.toFixed(2)), rem: Number((px / 16).toFixed(3)) };
    }),
    [basePx, ratio]
  );

  const css = `:root {\n${steps.map((s) => `  --text-${s.token}: ${s.rem}rem; /* ${s.px}px */`).join('\n')}\n}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs">
          <span>Base (px)</span>
          <input type="number" min={10} max={32} value={basePx} onChange={(e) => setBasePx(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-xs text-center" />
        </label>
        <select value={ratio} onChange={(e) => setRatio(Number(e.target.value))} className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent">
          {TYPE_RATIOS.map((r) => (
            <option key={r.name} value={r.val} className="bg-white dark:bg-slate-900">
              {r.val} — {r.name}
            </option>
          ))}
        </select>
        <button type="button" onClick={() => void copy(css, 'ts')} className="hw-primary ml-auto rounded-md px-3.5 py-1.5 text-xs font-semibold">
          {copiedKey === 'ts' ? 'Copied CSS' : 'Copy CSS Tokens'}
        </button>
      </div>

      <div className="glass-recessed rounded-lg p-4 space-y-3">
        {[...steps].reverse().map((s) => (
          <div key={s.token} className="flex items-baseline gap-4 border-b border-[var(--hairline)] pb-2 last:border-0">
            <span className="w-28 shrink-0 font-mono text-[11px] text-[var(--text-muted)]">
              --text-{s.token} · {s.px}px
            </span>
            <span className="truncate font-semibold text-[var(--text-primary)]" style={{ fontSize: `${Math.min(56, s.px)}px`, lineHeight: 1.15 }}>
              Design Systems
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

const FONT_PAIRS = [
  { name: 'Editorial Serif + Sans', heading: 'Georgia, Cambria, serif', body: 'Inter, system-ui, sans-serif' },
  { name: 'Swiss Neo-Grotesque', heading: '"Helvetica Neue", Arial, sans-serif', body: 'Inter, system-ui, sans-serif' },
  { name: 'Technical / Docs', heading: 'Inter, system-ui, sans-serif', body: '"JetBrains Mono", ui-monospace, monospace' },
  { name: 'Classic Book', heading: '"Palatino Linotype", Georgia, serif', body: 'Georgia, serif' },
];

export const FontPairingTool: React.FC = () => {
  const [pairIdx, setPairIdx] = useState(0);
  const [headline, setHeadline] = useState('Clarity through intentional typography.');
  const [body, setBody] = useState('Strong heading contrast paired with calm, readable body copy makes interfaces effortless to scan.');
  const pair = FONT_PAIRS[pairIdx];
  const { copiedKey, copy } = useCopyFlag();

  const css = `h1, h2 { font-family: ${pair.heading}; }\nbody, p { font-family: ${pair.body}; }`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {FONT_PAIRS.map((p, i) => (
          <button key={p.name} type="button" onClick={() => setPairIdx(i)} className={`rounded-md px-3 py-1.5 text-xs font-semibold ${pairIdx === i ? 'hw-primary' : 'glass-pill'}`}>
            {p.name}
          </button>
        ))}
        <button type="button" onClick={() => void copy(css, 'fp')} className="glass-pill ml-auto rounded-md px-3 py-1.5 text-xs font-semibold">
          {copiedKey === 'fp' ? 'Copied CSS' : 'Copy CSS'}
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className="glass-recessed rounded-md px-3 py-2 text-xs" />
        <input type="text" value={body} onChange={(e) => setBody(e.target.value)} className="glass-recessed rounded-md px-3 py-2 text-xs" />
      </div>
      <div className="glass-recessed rounded-xl p-6 space-y-3">
        <h3 className="text-2xl sm:text-3xl font-bold text-[var(--text-primary)]" style={{ fontFamily: pair.heading }}>
          {headline}
        </h3>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)] max-w-2xl" style={{ fontFamily: pair.body }}>
          {body}
        </p>
      </div>
    </div>
  );
};

export const SpacingCalculatorTool: React.FC = () => {
  const [base, setBase] = useState(4);
  const [rootPx, setRootPx] = useState(16);
  const { copiedKey, copy } = useCopyFlag();

  const steps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24].map((n) => {
    const px = n * base;
    return { token: n, px, rem: Number((px / rootPx).toFixed(4)) };
  });
  const css = `:root {\n${steps.map((s) => `  --space-${s.token}: ${s.rem}rem; /* ${s.px}px */`).join('\n')}\n}`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-xs">
          <span>Base Step (px)</span>
          <input type="number" min={1} max={16} value={base} onChange={(e) => setBase(Math.max(1, Number(e.target.value)))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-xs text-center" />
        </label>
        <label className="flex items-center gap-2 text-xs">
          <span>Root (px)</span>
          <input type="number" min={8} max={32} value={rootPx} onChange={(e) => setRootPx(Math.max(8, Number(e.target.value)))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-xs text-center" />
        </label>
        <button type="button" onClick={() => void copy(css, 'sp')} className="hw-primary ml-auto rounded-md px-3.5 py-1.5 text-xs font-semibold">
          {copiedKey === 'sp' ? 'Copied CSS' : 'Copy CSS Tokens'}
        </button>
      </div>
      <div className="glass-recessed rounded-lg p-4 space-y-2">
        {steps.map((s) => (
          <div key={s.token} className="flex items-center gap-3 font-mono text-xs">
            <span className="w-24 shrink-0 text-[var(--text-muted)]">--space-{s.token}</span>
            <span className="w-24 shrink-0 font-bold text-[var(--text-primary)]">{s.px}px / {s.rem}rem</span>
            <div className="h-3 rounded bg-[var(--accent)]" style={{ width: `${Math.min(260, s.px * 2)}px` }} />
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 4. RESPONSIVE FONT, ASPECT RATIO & DPI ---------------- */
export const ResponsiveFontCalculatorTool: React.FC = () => {
  const [minPx, setMinPx] = useState(18);
  const [maxPx, setMaxPx] = useState(44);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);
  const [simVw, setSimVw] = useState(768);
  const { copiedKey, copy } = useCopyFlag();

  const slope = (maxPx - minPx) / Math.max(1, maxVw - minVw);
  const yAxis = minPx - slope * minVw;
  const clampCss = `font-size: clamp(${(minPx / 16).toFixed(3)}rem, ${(yAxis / 16).toFixed(4)}rem + ${(slope * 100).toFixed(3)}vw, ${(maxPx / 16).toFixed(3)}rem);`;
  const simSize = Math.min(maxPx, Math.max(minPx, yAxis + slope * simVw));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
        {[
          ['Min Font (px)', minPx, setMinPx],
          ['Max Font (px)', maxPx, setMaxPx],
          ['Min Viewport (px)', minVw, setMinVw],
          ['Max Viewport (px)', maxVw, setMaxVw],
        ].map(([lbl, v, setter]) => (
          <label key={String(lbl)} className="space-y-1">
            <span className="text-[var(--text-muted)]">{lbl as string}</span>
            <input type="number" value={v as number} onChange={(e) => (setter as (n: number) => void)(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" />
          </label>
        ))}
      </div>
      <div className="glass-recessed rounded-lg p-4 space-y-3">
        <label className="flex items-center justify-between gap-3 text-xs">
          <span>Simulated Viewport Width: <strong className="font-mono">{simVw}px</strong> → <strong className="font-mono text-[var(--accent)]">{simSize.toFixed(1)}px</strong></span>
          <input type="range" min={320} max={1600} value={simVw} onChange={(e) => setSimVw(Number(e.target.value))} className="w-52" />
        </label>
        <div className="font-bold text-[var(--text-primary)] truncate" style={{ fontSize: `${simSize}px`, lineHeight: 1.2 }}>
          Fluid Responsive Heading
        </div>
      </div>
      <div className="glass-recessed rounded-lg p-3.5 flex items-center justify-between gap-2">
        <code className="font-mono text-xs text-[var(--accent)] break-all">{clampCss}</code>
        <button type="button" onClick={() => void copy(clampCss, 'rf')} className="hw-primary shrink-0 rounded px-3 py-1.5 text-xs font-semibold">
          {copiedKey === 'rf' ? 'Copied' : 'Copy CSS'}
        </button>
      </div>
    </div>
  );
};

function gcd(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

export const AspectRatioTool: React.FC = () => {
  const [w, setW] = useState(1920);
  const [h, setH] = useState(1080);
  const [lockRatio, setLockRatio] = useState(true);
  const ratio = w / Math.max(1, h);

  const g = gcd(w, h);
  const rw = Math.round(w / g);
  const rh = Math.round(h / g);

  const applyPreset = (pw: number, ph: number) => {
    setW(pw);
    setH(ph);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          ['16:9 HD', 1920, 1080],
          ['4:3', 1600, 1200],
          ['1:1 Square', 1080, 1080],
          ['9:16 Vertical', 1080, 1920],
          ['21:9 Ultrawide', 2560, 1080],
          ['3:2 Photo', 1500, 1000],
        ].map(([lbl, pw, ph]) => (
          <button key={String(lbl)} type="button" onClick={() => applyPreset(pw as number, ph as number)} className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold">
            {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
        <label className="space-y-1 text-xs">
          <span>Width (px)</span>
          <input
            type="number"
            min={1}
            value={w}
            onChange={(e) => {
              const nw = Math.max(1, Number(e.target.value));
              setW(nw);
              if (lockRatio) setH(Math.max(1, Math.round(nw / ratio)));
            }}
            className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="space-y-1 text-xs">
          <span>Height (px)</span>
          <input
            type="number"
            min={1}
            value={h}
            onChange={(e) => {
              const nh = Math.max(1, Number(e.target.value));
              setH(nh);
              if (lockRatio) setW(Math.max(1, Math.round(nh * ratio)));
            }}
            className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-sm"
          />
        </label>
        <label className="flex items-center gap-2 glass-recessed rounded-md px-3 py-2.5 text-xs font-semibold cursor-pointer">
          <input type="checkbox" checked={lockRatio} onChange={(e) => setLockRatio(e.target.checked)} />
          <span>Lock Ratio ({rw}:{rh})</span>
        </label>
      </div>

      <div className="glass-recessed rounded-xl p-6 flex flex-col items-center justify-center gap-3">
        <div
          className="border-2 border-[var(--accent)] bg-[var(--accent)]/12 flex items-center justify-center font-mono text-xs font-bold text-[var(--accent)]"
          style={{
            width: `${Math.min(260, Math.max(60, ratio >= 1 ? 220 : 220 * ratio))}px`,
            height: `${Math.min(200, Math.max(60, ratio >= 1 ? 220 / ratio : 220))}px`,
          }}
        >
          {rw} : {rh}
        </div>
        <div className="font-mono text-xs text-[var(--text-secondary)]">
          {w} × {h} px · Decimal ratio {ratio.toFixed(3)}
        </div>
      </div>
    </div>
  );
};

export const DpiCalculatorTool: React.FC = () => {
  const [pxW, setPxW] = useState(2480);
  const [pxH, setPxH] = useState(3508);
  const [dpi, setDpi] = useState(300);

  const inW = pxW / dpi;
  const inH = pxH / dpi;
  const cmW = inW * 2.54;
  const cmH = inH * 2.54;
  const quality =
    dpi >= 300 ? 'Photo / Crisp Print (300+ DPI)' : dpi >= 150 ? 'Standard Print (150–299 DPI)' : 'Screen / Draft (<150 DPI)';

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          ['A4 @ 300 DPI', 2480, 3508, 300],
          ['US Letter @ 300 DPI', 2550, 3300, 300],
          ['4×6 Photo @ 300 DPI', 1200, 1800, 300],
          ['1080p @ 96 DPI', 1920, 1080, 96],
        ].map(([lbl, w, h, d]) => (
          <button
            key={String(lbl)}
            type="button"
            onClick={() => {
              setPxW(w as number);
              setPxH(h as number);
              setDpi(d as number);
            }}
            className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            {lbl}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <label className="space-y-1"><span>Width (px)</span><input type="number" min={1} value={pxW} onChange={(e) => setPxW(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        <label className="space-y-1"><span>Height (px)</span><input type="number" min={1} value={pxH} onChange={(e) => setPxH(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        <label className="space-y-1"><span>DPI / PPI</span><input type="number" min={10} value={dpi} onChange={(e) => setDpi(Math.max(10, Number(e.target.value)))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-recessed rounded-lg p-3.5">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Inches</div>
          <div className="mt-1 font-mono text-sm font-bold">{inW.toFixed(2)}″ × {inH.toFixed(2)}″</div>
        </div>
        <div className="glass-recessed rounded-lg p-3.5">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Centimeters</div>
          <div className="mt-1 font-mono text-sm font-bold">{cmW.toFixed(2)} × {cmH.toFixed(2)} cm</div>
        </div>
        <div className="glass-recessed rounded-lg p-3.5">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Print Grade</div>
          <div className="mt-1 text-xs font-bold text-[var(--accent)]">{quality}</div>
        </div>
      </div>
    </div>
  );
};
