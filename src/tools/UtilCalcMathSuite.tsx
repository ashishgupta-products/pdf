import React, { useState, useMemo } from 'react';
import { Copy, Check, Trash2, Delete } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. SCIENTIFIC CALCULATOR (SAFE PARSER) ---------------- */
type AngleMode = 'DEG' | 'RAD' | 'GRAD';

function factorialNum(n: number): number {
  if (!Number.isFinite(n) || n < 0 || !Number.isInteger(n) || n > 170) return NaN;
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y) [x, y] = [y, x % y];
  return x || 1;
}

function nCrNum(n: number, r: number): number {
  if (r < 0 || n < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) return NaN;
  return factorialNum(n) / (factorialNum(r) * factorialNum(n - r));
}

function nPrNum(n: number, r: number): number {
  if (r < 0 || n < 0 || r > n || !Number.isInteger(n) || !Number.isInteger(r)) return NaN;
  return factorialNum(n) / factorialNum(n - r);
}

function evalMathExpr(expr: string, angle: AngleMode, ans: number): number {
  const clean = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(')
    .replace(/\bmod\b/gi, '%');

  type Tok = { type: 'num'; v: number } | { type: 'id'; v: string } | { type: 'op'; v: string };
  const tokens: Tok[] = [];
  let i = 0;
  while (i < clean.length) {
    const ch = clean[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < clean.length && /[\d.eE]/.test(clean[i])) {
        if ((clean[i] === 'e' || clean[i] === 'E') && (clean[i + 1] === '+' || clean[i + 1] === '-')) {
          numStr += clean[i] + clean[i + 1];
          i += 2;
        } else {
          numStr += clean[i++];
        }
      }
      tokens.push({ type: 'num', v: Number(numStr) });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < clean.length && /[a-zA-Z0-9_]/.test(clean[i])) id += clean[i++];
      tokens.push({ type: 'id', v: id.toLowerCase() });
      continue;
    }
    if ('+-*/^%!(),'.includes(ch)) {
      tokens.push({ type: 'op', v: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}"`);
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const eat = () => tokens[pos++];

  const toRad = (v: number) => (angle === 'DEG' ? (v * Math.PI) / 180 : angle === 'GRAD' ? (v * Math.PI) / 200 : v);
  const fromRad = (v: number) => (angle === 'DEG' ? (v * 180) / Math.PI : angle === 'GRAD' ? (v * 200) / Math.PI : v);

  function parseExpr(): number {
    let left = parseTerm();
    while (peek()?.type === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = eat()!.v;
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  }

  function parseTerm(): number {
    let left = parsePower();
    while (
      peek()?.type === 'op' &&
      (peek()!.v === '*' || peek()!.v === '/' || peek()!.v === '%')
    ) {
      const op = eat()!.v;
      const right = parsePower();
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  }

  function parsePower(): number {
    const base = parseUnary();
    if (peek()?.type === 'op' && peek()!.v === '^') {
      eat();
      return base ** parsePower();
    }
    return base;
  }

  function parseUnary(): number {
    if (peek()?.type === 'op' && (peek()!.v === '+' || peek()!.v === '-')) {
      const op = eat()!.v;
      return op === '-' ? -parseUnary() : parseUnary();
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'op' && peek()!.v === '!') {
      eat();
      val = factorialNum(val);
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Unexpected end of expression');
    if (tok.type === 'num') {
      eat();
      // Implicit multiplication like 2pi or 2(3)
      const nxt = peek();
      if (nxt && (nxt.type === 'id' || (nxt.type === 'op' && nxt.v === '('))) {
        return tok.v * parsePrimary();
      }
      return tok.v;
    }
    if (tok.type === 'op' && tok.v === '(') {
      eat();
      const val = parseExpr();
      if (peek()?.type !== 'op' || peek()!.v !== ')') throw new Error('Missing )');
      eat();
      return val;
    }
    if (tok.type === 'id') {
      eat();
      if (tok.v === 'pi') return Math.PI;
      if (tok.v === 'e') return Math.E;
      if (tok.v === 'ans') return ans;
      if (peek()?.type === 'op' && peek()!.v === '(') {
        eat();
        const args: number[] = [];
        if (!(peek()?.type === 'op' && peek()!.v === ')')) {
          args.push(parseExpr());
          while (peek()?.type === 'op' && peek()!.v === ',') {
            eat();
            args.push(parseExpr());
          }
        }
        if (peek()?.type !== 'op' || peek()!.v !== ')') throw new Error('Missing )');
        eat();
        const a = args[0] ?? 0;
        const b = args[1] ?? 0;
        switch (tok.v) {
          case 'sin': return Math.sin(toRad(a));
          case 'cos': return Math.cos(toRad(a));
          case 'tan': return Math.tan(toRad(a));
          case 'asin': return fromRad(Math.asin(a));
          case 'acos': return fromRad(Math.acos(a));
          case 'atan': return fromRad(Math.atan(a));
          case 'sinh': return Math.sinh(a);
          case 'cosh': return Math.cosh(a);
          case 'tanh': return Math.tanh(a);
          case 'ln': return Math.log(a);
          case 'log': return Math.log10(a);
          case 'log2': return Math.log2(a);
          case 'sqrt': return Math.sqrt(a);
          case 'cbrt': return Math.cbrt(a);
          case 'abs': return Math.abs(a);
          case 'round': return Math.round(a);
          case 'floor': return Math.floor(a);
          case 'ceil': return Math.ceil(a);
          case 'ncr': return nCrNum(a, b);
          case 'npr': return nPrNum(a, b);
          case 'gcd': return gcdNum(a, b);
          default: throw new Error(`Unknown function ${tok.v}`);
        }
      }
      throw new Error(`Unknown identifier ${tok.v}`);
    }
    throw new Error('Invalid syntax');
  }

  const out = parseExpr();
  if (pos < tokens.length) throw new Error('Unexpected trailing tokens');
  return out;
}

export const ScientificCalculatorTool: React.FC<{ pro?: boolean }> = ({ pro = false }) => {
  const [expr, setExpr] = useState(pro ? '2 * sin(30) + sqrt(16) * 3!' : '125 * 8 + 64 / 4');
  const [angle, setAngle] = useState<AngleMode>('DEG');
  const [second, setSecond] = useState(false);
  const [ans, setAns] = useState(0);
  const [memory, setMemory] = useState(0);
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);
  const { copiedKey, copy } = useCopyFlag();

  const evaluated = useMemo(() => {
    if (!expr.trim()) return { ok: true as const, val: 0, text: '0' };
    try {
      const val = evalMathExpr(expr, angle, ans);
      const text = Number.isFinite(val) ? Number(val.toPrecision(12)).toString() : String(val);
      return { ok: true as const, val, text };
    } catch (e) {
      return { ok: false as const, val: NaN, text: e instanceof Error ? e.message : 'Error' };
    }
  }, [expr, angle, ans]);

  const commitEval = () => {
    if (!evaluated.ok || Number.isNaN(evaluated.val)) return;
    setAns(evaluated.val);
    setHistory((prev) => [{ expr, res: evaluated.text }, ...prev].slice(0, 20));
  };

  const insert = (tok: string) => setExpr((prev) => prev + tok);

  const keys: { label: string; alt?: string; val: string; altVal?: string }[] = [
    { label: 'sin', alt: 'asin', val: 'sin(', altVal: 'asin(' },
    { label: 'cos', alt: 'acos', val: 'cos(', altVal: 'acos(' },
    { label: 'tan', alt: 'atan', val: 'tan(', altVal: 'atan(' },
    { label: 'ln', alt: 'e^', val: 'ln(', altVal: 'e^(' },
    { label: 'log', alt: 'log2', val: 'log(', altVal: 'log2(' },
    { label: '√', alt: '∛', val: 'sqrt(', altVal: 'cbrt(' },
    { label: 'x^y', val: '^' },
    { label: 'n!', val: '!' },
    { label: '(', val: '(' },
    { label: ')', val: ')' },
    ...(pro
      ? [
          { label: 'nCr', val: 'ncr(' },
          { label: 'nPr', val: 'npr(' },
          { label: 'gcd', val: 'gcd(' },
          { label: 'mod', val: ' mod ' },
          { label: 'Ans', val: 'ans' },
        ]
      : []),
    { label: '7', val: '7' }, { label: '8', val: '8' }, { label: '9', val: '9' }, { label: '÷', val: '/' }, { label: 'π', val: 'pi' },
    { label: '4', val: '4' }, { label: '5', val: '5' }, { label: '6', val: '6' }, { label: '×', val: '*' }, { label: 'e', val: 'e' },
    { label: '1', val: '1' }, { label: '2', val: '2' }, { label: '3', val: '3' }, { label: '−', val: '-' }, { label: ',', val: ',' },
    { label: '0', val: '0' }, { label: '.', val: '.' }, { label: '%', val: '%' }, { label: '+', val: '+' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-8 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex gap-1">
            {(['DEG', 'RAD', 'GRAD'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setAngle(m)}
                className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${angle === m ? 'hw-primary' : 'glass-pill'}`}
              >
                {m}
              </button>
            ))}
          </div>
          {pro && (
            <div className="flex items-center gap-1 font-mono text-xs">
              <button type="button" onClick={() => setSecond((v) => !v)} className={`rounded px-2.5 py-1 font-semibold ${second ? 'hw-primary' : 'glass-pill'}`}>2nd</button>
              <button type="button" onClick={() => setMemory(0)} className="glass-pill rounded px-2 py-1">MC</button>
              <button type="button" onClick={() => insert(String(memory))} className="glass-pill rounded px-2 py-1">MR</button>
              <button type="button" onClick={() => evaluated.ok && setMemory(evaluated.val)} className="glass-pill rounded px-2 py-1">MS</button>
              <button type="button" onClick={() => evaluated.ok && setMemory((m) => m + evaluated.val)} className="glass-pill rounded px-2 py-1">M+</button>
            </div>
          )}
        </div>

        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') commitEval(); }}
            className="w-full bg-transparent font-mono text-sm text-[var(--text-secondary)] focus:outline-none"
          />
          <div className="flex items-center justify-between gap-2">
            <div className={`font-mono text-2xl font-bold break-all ${evaluated.ok ? 'text-[var(--text-primary)]' : 'text-rose-500 text-sm'}`}>
              {evaluated.ok ? `= ${evaluated.text}` : evaluated.text}
            </div>
            {evaluated.ok && (
              <button type="button" onClick={() => void copy(evaluated.text, 'calc')} className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold">
                {copiedKey === 'calc' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'calc' ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-5 gap-1.5">
          {keys.map((k) => {
            const lbl = second && k.alt ? k.alt : k.label;
            const val = second && k.altVal ? k.altVal : k.val;
            return (
              <button
                key={k.label}
                type="button"
                onClick={() => insert(val)}
                className="glass-pill rounded-md py-2.5 font-mono text-xs font-semibold hover:text-[var(--accent)]"
              >
                {lbl}
              </button>
            );
          })}
          <button type="button" onClick={() => setExpr((e) => e.slice(0, -1))} aria-label="Backspace" title="Backspace" className="glass-pill rounded-md py-2.5 font-mono text-xs font-semibold flex items-center justify-center"><Delete className="h-4 w-4" /></button>
          <button type="button" onClick={() => setExpr('')} className="glass-pill rounded-md py-2.5 font-mono text-xs font-semibold text-rose-500">AC</button>
          <button type="button" onClick={commitEval} className="hw-primary col-span-3 rounded-md py-2.5 font-mono text-xs font-bold">= Evaluate</button>
        </div>
      </div>

      <div className="lg:col-span-4 glass-recessed rounded-lg p-3.5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">History</span>
          {history.length > 0 && (
            <button type="button" onClick={() => setHistory([])} className="text-[var(--text-muted)] hover:text-rose-500">
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
        <div className="space-y-1.5 max-h-80 overflow-y-auto">
          {history.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">Press Enter or Evaluate to save calculations here.</p>
          ) : (
            history.map((h, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setExpr(h.expr)}
                className="w-full glass-panel rounded px-2.5 py-2 text-left font-mono text-xs"
              >
                <div className="truncate text-[var(--text-muted)]">{h.expr}</div>
                <div className="font-bold text-[var(--accent)]">= {h.res}</div>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. DEDICATED UNIT CONVERTERS ---------------- */
export type UnitCategory = 'length' | 'weight' | 'temperature' | 'speed' | 'area' | 'volume' | 'bytes';

const UNIT_TABLES: Record<Exclude<UnitCategory, 'temperature'>, { id: string; label: string; toBase: number }[]> = {
  length: [
    { id: 'm', label: 'Meters (m)', toBase: 1 },
    { id: 'km', label: 'Kilometers (km)', toBase: 1000 },
    { id: 'cm', label: 'Centimeters (cm)', toBase: 0.01 },
    { id: 'mm', label: 'Millimeters (mm)', toBase: 0.001 },
    { id: 'in', label: 'Inches (in)', toBase: 0.0254 },
    { id: 'ft', label: 'Feet (ft)', toBase: 0.3048 },
    { id: 'yd', label: 'Yards (yd)', toBase: 0.9144 },
    { id: 'mi', label: 'Miles (mi)', toBase: 1609.344 },
  ],
  weight: [
    { id: 'kg', label: 'Kilograms (kg)', toBase: 1 },
    { id: 'g', label: 'Grams (g)', toBase: 0.001 },
    { id: 'mg', label: 'Milligrams (mg)', toBase: 0.000001 },
    { id: 'lb', label: 'Pounds (lb)', toBase: 0.45359237 },
    { id: 'oz', label: 'Ounces (oz)', toBase: 0.028349523 },
    { id: 't', label: 'Metric Tonnes (t)', toBase: 1000 },
  ],
  speed: [
    { id: 'mps', label: 'Meters/sec (m/s)', toBase: 1 },
    { id: 'kph', label: 'Kilometers/hr (km/h)', toBase: 1 / 3.6 },
    { id: 'mph', label: 'Miles/hr (mph)', toBase: 0.44704 },
    { id: 'kt', label: 'Knots (kn)', toBase: 0.514444 },
  ],
  area: [
    { id: 'sqm', label: 'Square Meters (m²)', toBase: 1 },
    { id: 'sqkm', label: 'Square Km (km²)', toBase: 1e6 },
    { id: 'sqft', label: 'Square Feet (ft²)', toBase: 0.09290304 },
    { id: 'acre', label: 'Acres', toBase: 4046.8564224 },
    { id: 'ha', label: 'Hectares (ha)', toBase: 10000 },
  ],
  volume: [
    { id: 'l', label: 'Liters (L)', toBase: 1 },
    { id: 'ml', label: 'Milliliters (mL)', toBase: 0.001 },
    { id: 'gal', label: 'US Gallons (gal)', toBase: 3.785411784 },
    { id: 'cup', label: 'US Cups', toBase: 0.2365882365 },
    { id: 'floz', label: 'Fluid Ounces (fl oz)', toBase: 0.0295735296 },
  ],
  bytes: [
    { id: 'B', label: 'Bytes (B)', toBase: 1 },
    { id: 'KB', label: 'Kilobytes (KB · 1024)', toBase: 1024 },
    { id: 'MB', label: 'Megabytes (MB)', toBase: 1024 ** 2 },
    { id: 'GB', label: 'Gigabytes (GB)', toBase: 1024 ** 3 },
    { id: 'TB', label: 'Terabytes (TB)', toBase: 1024 ** 4 },
    { id: 'bit', label: 'Bits (b)', toBase: 0.125 },
  ],
};

export const DedicatedUnitConverterTool: React.FC<{ category: UnitCategory }> = ({ category }) => {
  const [val, setVal] = useState('1');
  const [fromUnit, setFromUnit] = useState(category === 'temperature' ? 'C' : UNIT_TABLES[category][0].id);

  const num = Number(val);

  if (category === 'temperature') {
    const c = Number.isNaN(num) ? 0 : fromUnit === 'C' ? num : fromUnit === 'F' ? ((num - 32) * 5) / 9 : num - 273.15;
    const rows = [
      { id: 'C', label: 'Celsius (°C)', v: c },
      { id: 'F', label: 'Fahrenheit (°F)', v: (c * 9) / 5 + 32 },
      { id: 'K', label: 'Kelvin (K)', v: c + 273.15 },
    ];
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input type="number" value={val} onChange={(e) => setVal(e.target.value)} className="glass-recessed flex-1 rounded-md px-3.5 py-2 font-mono text-sm" />
          <select value={fromUnit} onChange={(e) => setFromUnit(e.target.value)} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent">
            {rows.map((r) => <option key={r.id} value={r.id} className="bg-white dark:bg-slate-900">{r.label}</option>)}
          </select>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {rows.map((r) => (
            <div key={r.id} className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{r.label}</div>
              <div className="mt-1 font-mono text-base font-bold">{r.v.toFixed(2)}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const table = UNIT_TABLES[category];
  const activeUnit = table.find((u) => u.id === fromUnit) ?? table[0];
  const baseVal = Number.isNaN(num) ? 0 : num * activeUnit.toBase;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="number" value={val} onChange={(e) => setVal(e.target.value)} className="glass-recessed flex-1 min-w-[160px] rounded-md px-3.5 py-2 font-mono text-sm" />
        <select value={activeUnit.id} onChange={(e) => setFromUnit(e.target.value)} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent">
          {table.map((u) => <option key={u.id} value={u.id} className="bg-white dark:bg-slate-900">{u.label}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {table.map((u) => {
          const out = baseVal / u.toBase;
          return (
            <div key={u.id} className="glass-recessed rounded-lg p-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{u.label}</div>
              <div className="mt-0.5 font-mono text-sm font-bold text-[var(--text-primary)]">
                {Number.isFinite(out) ? Number(out.toPrecision(8)).toString() : '—'}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 3. PERCENTAGES, RATIOS & AVERAGES ---------------- */
export const PercentRatioTool: React.FC<{
  mode: 'percentage' | 'change' | 'ratio' | 'proportion' | 'average' | 'weighted';
}> = ({ mode }) => {
  const [a, setA] = useState(25);
  const [b, setB] = useState(200);
  const [c, setC] = useState(40);
  const [numsText, setNumsText] = useState('12, 18, 25, 30, 45');
  const [weightedText, setWeightedText] = useState('90:3\n85:4\n95:2');

  if (mode === 'average') {
    const nums = numsText.split(/[\s,;]+/).map(Number).filter((n) => !Number.isNaN(n));
    const sum = nums.reduce((s, n) => s + n, 0);
    const mean = nums.length ? sum / nums.length : 0;
    return (
      <div className="space-y-4">
        <textarea rows={4} value={numsText} onChange={(e) => setNumsText(e.target.value)} placeholder="Comma or space-separated numbers" className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs" />
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MEAN</div><div className="text-lg font-bold text-[var(--accent)]">{mean.toFixed(4).replace(/\.?0+$/, '')}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">SUM</div><div className="text-lg font-bold">{sum}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">COUNT</div><div className="text-lg font-bold">{nums.length}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'weighted') {
    const rows = weightedText
      .split(/\r?\n/)
      .map((l) => l.split(/[:,\s]+/).map(Number))
      .filter(([v, w]) => !Number.isNaN(v) && !Number.isNaN(w));
    const totalW = rows.reduce((s, [, w]) => s + w, 0);
    const wAvg = totalW ? rows.reduce((s, [v, w]) => s + v * w, 0) / totalW : 0;
    return (
      <div className="space-y-4">
        <textarea rows={5} value={weightedText} onChange={(e) => setWeightedText(e.target.value)} placeholder="value:weight per line" className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs" />
        <div className="glass-recessed rounded-lg p-4 font-mono">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Weighted Average (total weight {totalW})</div>
          <div className="mt-1 text-2xl font-bold text-[var(--accent)]">{wAvg.toFixed(4)}</div>
        </div>
      </div>
    );
  }

  if (mode === 'change') {
    const diff = b - a;
    const pct = a !== 0 ? (diff / Math.abs(a)) * 100 : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Initial Value</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>Final Value</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono">
          <div className="text-[10px] uppercase text-[var(--text-muted)]">Percentage Change</div>
          <div className="mt-1 text-2xl font-bold text-[var(--accent)]">
            {pct >= 0 ? '+' : ''}{pct.toFixed(2)}% ({diff >= 0 ? '+' : ''}{diff})
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'ratio' || mode === 'proportion') {
    const g = gcdNum(a, b);
    const x = a !== 0 ? (b * c) / a : 0;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>A</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>B</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>C (for A:B = C:X)</span><input type="number" value={c} onChange={(e) => setC(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Simplified Ratio</div>
            <div className="mt-1 text-lg font-bold">{Math.round(a / g)} : {Math.round(b / g)}</div>
          </div>
          <div className="glass-recessed rounded-lg p-3.5">
            <div className="text-[10px] uppercase text-[var(--text-muted)]">Proportion Solution (X)</div>
            <div className="mt-1 text-lg font-bold text-[var(--accent)]">{x.toFixed(4).replace(/\.?0+$/, '')}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 text-xs">
        <label className="space-y-1"><span>Value A / Percent</span><input type="number" value={a} onChange={(e) => setA(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        <label className="space-y-1"><span>Value B / Base</span><input type="number" value={b} onChange={(e) => setB(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">{a}% of {b}</div><div className="mt-1 text-lg font-bold text-[var(--accent)]">{((a / 100) * b).toFixed(4).replace(/\.?0+$/, '')}</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">{a} is what % of {b}</div><div className="mt-1 text-lg font-bold">{b !== 0 ? ((a / b) * 100).toFixed(2) : 0}%</div></div>
        <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">% difference</div><div className="mt-1 text-lg font-bold">{a + b !== 0 ? ((Math.abs(a - b) / ((Math.abs(a) + Math.abs(b)) / 2)) * 100).toFixed(2) : 0}%</div></div>
      </div>
    </div>
  );
};

/* ---------------- 4. MATH TOOLKIT (PRIME, GCD, FACTORIAL, ETC.) ---------------- */
export const MathToolkit: React.FC<{
  mode: 'prime' | 'gcd-lcm' | 'factorial' | 'exponent' | 'log' | 'modulo' | 'quadratic' | 'fraction' | 'resolution';
}> = ({ mode }) => {
  const [n1, setN1] = useState(mode === 'factorial' ? 12 : mode === 'quadratic' ? 1 : 84);
  const [n2, setN2] = useState(mode === 'quadratic' ? -5 : 36);
  const [n3, setN3] = useState(mode === 'quadratic' ? 6 : 2);
  const [n4, setN4] = useState(3);
  const [fracOp, setFracOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [diagIn, setDiagIn] = useState(27);

  if (mode === 'prime') {
    const n = Math.max(2, Math.floor(Math.abs(n1)));
    const factors: number[] = [];
    let rem = n;
    for (let d = 2; d * d <= rem; d++) {
      while (rem % d === 0) { factors.push(d); rem /= d; }
    }
    if (rem > 1) factors.push(rem);
    const isPrime = factors.length === 1 && factors[0] === n;
    const isP = (x: number) => {
      for (let d = 2; d * d <= x; d++) if (x % d === 0) return false;
      return x > 1;
    };
    let nextP = n + 1;
    while (!isP(nextP)) nextP++;

    return (
      <div className="space-y-4">
        <input type="number" min={2} value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">IS PRIME?</div><div className="mt-1 text-lg font-bold text-[var(--accent)]">{isPrime ? 'YES (Prime)' : 'NO (Composite)'}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">PRIME FACTORS</div><div className="mt-1 text-sm font-bold">{factors.join(' × ')}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">NEXT PRIME</div><div className="mt-1 text-lg font-bold">{nextP}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'gcd-lcm') {
    const g = gcdNum(n1, n2);
    const lcm = Math.abs(Math.round(n1) * Math.round(n2)) / g;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed rounded px-3 py-2 font-mono text-sm" />
          <input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed rounded px-3 py-2 font-mono text-sm" />
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">GCD</div><div className="text-xl font-bold text-[var(--accent)]">{g}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">LCM</div><div className="text-xl font-bold">{lcm}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'factorial') {
    const n = Math.max(0, Math.min(500, Math.floor(n1)));
    let fact = 1n;
    for (let i = 2n; i <= BigInt(n); i++) fact *= i;
    return (
      <div className="space-y-4">
        <input type="number" min={0} max={500} value={n} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-44 rounded px-3 py-2 font-mono text-sm" />
        <div className="glass-recessed rounded-lg p-4 font-mono text-xs break-all">
          <div className="text-[10px] text-[var(--text-muted)] mb-1">{n}! ({fact.toString().length} digits)</div>
          {fact.toString()}
        </div>
      </div>
    );
  }

  if (mode === 'exponent') {
    const pow = n1 ** n2;
    const root = n2 !== 0 ? n1 ** (1 / n2) : NaN;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Base / Radicand (x)</span><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>Exponent / Root (n)</span><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        </div>
        <div className="grid grid-cols-2 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">xⁿ</div><div className="text-lg font-bold text-[var(--accent)]">{pow}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">ⁿ√x</div><div className="text-lg font-bold">{Number.isFinite(root) ? root.toFixed(6).replace(/\.?0+$/, '') : '—'}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'log') {
    const val = Math.max(1e-12, n1);
    const base = Math.max(1e-12, n2 === 1 ? 10 : n2);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Value (x &gt; 0)</span><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>Custom Base (b)</span><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
          <div className="glass-recessed rounded-lg p-3"><div className="text-[var(--text-muted)]">log_b(x)</div><div className="font-bold text-[var(--accent)]">{(Math.log(val) / Math.log(base)).toFixed(6)}</div></div>
          <div className="glass-recessed rounded-lg p-3"><div className="text-[var(--text-muted)]">ln(x)</div><div className="font-bold">{Math.log(val).toFixed(6)}</div></div>
          <div className="glass-recessed rounded-lg p-3"><div className="text-[var(--text-muted)]">log₁₀(x)</div><div className="font-bold">{Math.log10(val).toFixed(6)}</div></div>
          <div className="glass-recessed rounded-lg p-3"><div className="text-[var(--text-muted)]">log₂(x)</div><div className="font-bold">{Math.log2(val).toFixed(6)}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'modulo') {
    const div = n2 === 0 ? 1 : n2;
    const rem = n1 % div;
    const mod = ((n1 % div) + Math.abs(div)) % Math.abs(div);
    const q = Math.trunc(n1 / div);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 text-xs">
          <label className="space-y-1"><span>Dividend (a)</span><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
          <label className="space-y-1"><span>Divisor (b)</span><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono text-sm" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">MODULO</div><div className="text-lg font-bold text-[var(--accent)]">{mod}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">REMAINDER</div><div className="text-lg font-bold">{rem}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[10px] text-[var(--text-muted)]">QUOTIENT</div><div className="text-lg font-bold">{q}</div></div>
        </div>
      </div>
    );
  }

  if (mode === 'quadratic') {
    const a = n1 || 1, b = n2, c = n3;
    const disc = b * b - 4 * a * c;
    const roots =
      disc >= 0
        ? [
            ((-b + Math.sqrt(disc)) / (2 * a)).toFixed(4).replace(/\.?0+$/, ''),
            ((-b - Math.sqrt(disc)) / (2 * a)).toFixed(4).replace(/\.?0+$/, ''),
          ]
        : [
            `${(-b / (2 * a)).toFixed(3)} + ${(Math.sqrt(-disc) / (2 * a)).toFixed(3)}i`,
            `${(-b / (2 * a)).toFixed(3)} - ${(Math.sqrt(-disc) / (2 * a)).toFixed(3)}i`,
          ];
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>a</span><input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>b</span><input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>c</span><input type="number" value={n3} onChange={(e) => setN3(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono text-xs space-y-1">
          <div>Discriminant (Δ): <strong>{disc}</strong></div>
          <div className="text-base font-bold text-[var(--accent)]">x₁ = {roots[0]} · x₂ = {roots[1]}</div>
        </div>
      </div>
    );
  }

  if (mode === 'resolution') {
    const w = Math.max(1, n1 === 84 ? 2560 : n1);
    const h = Math.max(1, n2 === 36 ? 1440 : n2);
    const g = gcdNum(w, h);
    const mp = (w * h) / 1e6;
    const ppi = Math.sqrt(w * w + h * h) / Math.max(1, diagIn);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Width (px)</span><input type="number" value={w} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Height (px)</span><input type="number" value={h} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Diagonal (in)</span><input type="number" value={diagIn} onChange={(e) => setDiagIn(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono text-xs">
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">MEGAPIXELS</div><div className="text-lg font-bold text-[var(--accent)]">{mp.toFixed(2)} MP</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">ASPECT RATIO</div><div className="text-lg font-bold">{w / g}:{h / g}</div></div>
          <div className="glass-recessed rounded-lg p-3.5"><div className="text-[var(--text-muted)]">PIXEL DENSITY</div><div className="text-lg font-bold">{ppi.toFixed(1)} PPI</div></div>
        </div>
      </div>
    );
  }

  // Fraction Calculator
  const d1 = n2 || 1, d2 = n4 || 1;
  let rn = 0, rd = 1;
  if (fracOp === '+') { rn = n1 * d2 + n3 * d1; rd = d1 * d2; }
  else if (fracOp === '-') { rn = n1 * d2 - n3 * d1; rd = d1 * d2; }
  else if (fracOp === '*') { rn = n1 * n3; rd = d1 * d2; }
  else { rn = n1 * d2; rd = d1 * (n3 || 1); }
  const fg = gcdNum(rn, rd);
  const sn = rn / fg, sd = rd / fg;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 font-mono">
        <input type="number" value={n1} onChange={(e) => setN1(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-2 text-center" />
        <span>/</span>
        <input type="number" value={n2} onChange={(e) => setN2(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-2 text-center" />
        <select value={fracOp} onChange={(e) => setFracOp(e.target.value as typeof fracOp)} className="glass-pill rounded px-3 py-2 font-bold bg-transparent">
          {['+', '-', '*', '/'].map((o) => <option key={o} value={o} className="bg-white dark:bg-slate-900">{o}</option>)}
        </select>
        <input type="number" value={n3} onChange={(e) => setN3(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-2 text-center" />
        <span>/</span>
        <input type="number" value={n4} onChange={(e) => setN4(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-2 text-center" />
      </div>
      <div className="glass-recessed rounded-lg p-4 font-mono">
        <div className="text-xl font-bold text-[var(--accent)]">= {sn} / {sd}</div>
        <div className="text-xs text-[var(--text-muted)]">Decimal: {(sn / sd).toFixed(6).replace(/\.?0+$/, '')}</div>
      </div>
    </div>
  );
};

/* ---------------- 5. ROMAN NUMERALS & NUMBER TO WORDS ---------------- */
const ROMAN_MAP: [number, string][] = [
  [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'],
  [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
];

function intToRoman(num: number): string {
  if (num < 1 || num > 3999) return 'Out of range (1–3999)';
  let n = Math.floor(num), out = '';
  for (const [val, sym] of ROMAN_MAP) {
    while (n >= val) { out += sym; n -= val; }
  }
  return out;
}

function romanToInt(str: string): number | null {
  const s = str.trim().toUpperCase();
  if (!/^[IVXLCDM]+$/.test(s)) return null;
  const vals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = vals[s[i]], nxt = vals[s[i + 1]] ?? 0;
    total += cur < nxt ? -cur : cur;
  }
  return total;
}

const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const SCALES = ['', 'thousand', 'million', 'billion', 'trillion'];

function chunkToWords(n: number): string {
  const parts: string[] = [];
  if (n >= 100) {
    parts.push(`${ONES[Math.floor(n / 100)]} hundred`);
    n %= 100;
  }
  if (n >= 20) {
    parts.push(TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : ''));
  } else if (n > 0) {
    parts.push(ONES[n]);
  }
  return parts.join(' ');
}

function numberToEnglishWords(num: number): string {
  if (!Number.isFinite(num)) return 'Invalid number';
  if (num === 0) return 'zero';
  const neg = num < 0;
  let intPart = Math.floor(Math.abs(num));
  const chunks: string[] = [];
  let scaleIdx = 0;
  while (intPart > 0) {
    const rem = intPart % 1000;
    if (rem > 0) chunks.unshift(`${chunkToWords(rem)}${SCALES[scaleIdx] ? ' ' + SCALES[scaleIdx] : ''}`);
    intPart = Math.floor(intPart / 1000);
    scaleIdx++;
  }
  return (neg ? 'minus ' : '') + chunks.join(', ');
}

export const NumberWordsRomanTool: React.FC<{ mode: 'roman' | 'words' | 'amount' }> = ({ mode }) => {
  const [text, setText] = useState(mode === 'roman' ? '2026' : mode === 'amount' ? '1485.50' : '42195');
  const [currency, setCurrency] = useState<'dollars' | 'rupees' | 'euros' | 'pounds'>('dollars');

  if (mode === 'roman') {
    const asNum = Number(text);
    const out = !Number.isNaN(asNum) && text.trim() !== '' ? intToRoman(asNum) : romanToInt(text) ?? 'Invalid Roman numeral';
    return (
      <div className="space-y-4">
        <input type="text" value={text} onChange={(e) => setText(e.target.value)} placeholder="Enter number (1–3999) or Roman numeral (MMXXVI)" className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-base" />
        <div className="glass-recessed rounded-lg p-4 font-mono text-2xl font-bold text-[var(--accent)]">{String(out)}</div>
      </div>
    );
  }

  const num = Number(text);
  const whole = Math.floor(Math.abs(num || 0));
  const cents = Math.round((Math.abs(num || 0) - whole) * 100);
  const subUnit = currency === 'rupees' ? 'paise' : currency === 'pounds' ? 'pence' : 'cents';
  const out =
    mode === 'amount'
      ? `${numberToEnglishWords(whole)} ${currency}${cents > 0 ? ` and ${numberToEnglishWords(cents)} ${subUnit}` : ''} only`
      : numberToEnglishWords(num);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="number" step={mode === 'amount' ? '0.01' : '1'} value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed flex-1 rounded-lg px-4 py-2.5 font-mono text-base" />
        {mode === 'amount' && (
          <select value={currency} onChange={(e) => setCurrency(e.target.value as typeof currency)} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold capitalize bg-transparent">
            {(['dollars', 'rupees', 'euros', 'pounds'] as const).map((c) => <option key={c} value={c} className="bg-white dark:bg-slate-900">{c}</option>)}
          </select>
        )}
      </div>
      <div className="glass-recessed rounded-lg p-4 text-base font-semibold capitalize text-[var(--text-primary)]">{out}</div>
    </div>
  );
};
