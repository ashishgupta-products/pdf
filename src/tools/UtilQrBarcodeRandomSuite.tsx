import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { Download, RefreshCw } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';

/* ---------------- 1. WI-FI & VCARD QR GENERATORS ---------------- */
export const WifiVcardQrTool: React.FC<{ mode: 'wifi' | 'vcard' }> = ({ mode }) => {
  const [ssid, setSsid] = useState('Jellykit-Guest');
  const [wifiPass, setWifiPass] = useState('local-only-2026');
  const [wifiAuth, setWifiAuth] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [hidden, setHidden] = useState(false);

  const [fullName, setFullName] = useState('Ada Lovelace');
  const [org, setOrg] = useState('Jellykit Studio');
  const [phone, setPhone] = useState('+1-415-555-0199');
  const [email, setEmail] = useState('ada@jellykit.site');
  const [website, setWebsite] = useState('https://jellykit.site');

  const [qrPng, setQrPng] = useState('');
  const [qrSvg, setQrSvg] = useState('');

  const payload = useMemo(() => {
    if (mode === 'wifi') {
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiAuth};S:${esc(ssid)};P:${wifiAuth === 'nopass' ? '' : esc(wifiPass)};H:${hidden};;`;
    }
    return [
      'BEGIN:VCARD',
      'VERSION:3.0',
      `FN:${fullName}`,
      `ORG:${org}`,
      `TEL:${phone}`,
      `EMAIL:${email}`,
      `URL:${website}`,
      'END:VCARD',
    ].join('\n');
  }, [mode, ssid, wifiPass, wifiAuth, hidden, fullName, org, phone, email, website]);

  useEffect(() => {
    void QRCode.toDataURL(payload, { width: 280, margin: 2 }).then(setQrPng).catch(() => setQrPng(''));
    void QRCode.toString(payload, { type: 'svg', margin: 2 }).then(setQrSvg).catch(() => setQrSvg(''));
  }, [payload]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
      <div className="md:col-span-7 space-y-3 text-xs">
        {mode === 'wifi' ? (
          <>
            <label className="block space-y-1"><span>Network Name (SSID)</span><input type="text" value={ssid} onChange={(e) => setSsid(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
            <div className="grid grid-cols-2 gap-2.5">
              <label className="space-y-1">
                <span>Security</span>
                <select value={wifiAuth} onChange={(e) => setWifiAuth(e.target.value as typeof wifiAuth)} className="glass-pill w-full rounded px-3 py-2 bg-transparent">
                  <option value="WPA" className="bg-white dark:bg-slate-900">WPA / WPA2</option>
                  <option value="WEP" className="bg-white dark:bg-slate-900">WEP</option>
                  <option value="nopass" className="bg-white dark:bg-slate-900">Open (None)</option>
                </select>
              </label>
              <label className="space-y-1"><span>Password</span><input type="text" value={wifiPass} disabled={wifiAuth === 'nopass'} onChange={(e) => setWifiPass(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono disabled:opacity-40" /></label>
            </div>
            <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={hidden} onChange={(e) => setHidden(e.target.checked)} /><span>Hidden network</span></label>
          </>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="space-y-1"><span>Full Name</span><input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="glass-recessed w-full rounded px-3 py-2" /></label>
            <label className="space-y-1"><span>Organization</span><input type="text" value={org} onChange={(e) => setOrg(e.target.value)} className="glass-recessed w-full rounded px-3 py-2" /></label>
            <label className="space-y-1"><span>Phone</span><input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
            <label className="space-y-1"><span>Email</span><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
            <label className="sm:col-span-2 space-y-1"><span>Website</span><input type="text" value={website} onChange={(e) => setWebsite(e.target.value)} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          </div>
        )}
        <pre className="glass-recessed rounded-lg p-3 font-mono text-[11px] whitespace-pre-wrap break-all">{payload}</pre>
      </div>

      <div className="md:col-span-5 glass-recessed rounded-xl p-5 flex flex-col items-center gap-3">
        {qrPng && <img src={qrPng} alt="QR Code" className="rounded-lg bg-white p-2 border border-[var(--border-plate)]" />}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              if (!qrPng) return;
              const a = document.createElement('a');
              a.href = qrPng;
              a.download = `${mode}-qr.png`;
              a.click();
            }}
            className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={() => qrSvg && downloadBlob(new Blob([qrSvg], { type: 'image/svg+xml' }), `${mode}-qr.svg`)}
            className="glass-pill inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> SVG
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. QR CODE SCANNER ---------------- */
interface BarcodeDetectorLike {
  detect(source: ImageBitmapSource): Promise<{ rawValue: string; format?: string }[]>;
}

export const QrScannerTool: React.FC = () => {
  const [results, setResults] = useState<string[]>([]);
  const [err, setErr] = useState('');
  const [preview, setPreview] = useState('');

  const scanFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setErr('');
    setResults([]);
    setPreview(URL.createObjectURL(f));
    const win = window as unknown as { BarcodeDetector?: new (opts?: { formats?: string[] }) => BarcodeDetectorLike };
    if (!win.BarcodeDetector) {
      setErr('Native BarcodeDetector API is not available in this browser (supported in Chrome/Edge on desktop & Android).');
      return;
    }
    try {
      const detector = new win.BarcodeDetector({ formats: ['qr_code', 'ean_13', 'upc_a', 'code_128'] });
      const bmp = await createImageBitmap(f);
      const found = await detector.detect(bmp);
      if (found.length === 0) setErr('No QR code or barcode detected in this image.');
      else setResults(found.map((d) => d.rawValue));
    } catch {
      setErr('Failed to decode image.');
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop accept="image/*" label="Drop an image or screenshot containing a QR code" hint="Decoded locally in your browser using BarcodeDetector" onFiles={(f) => void scanFile(f)} />
      {preview && <img src={preview} alt="Scanned QR" className="max-h-52 rounded-lg border border-[var(--border-plate)]" />}
      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}
      {results.map((val, i) => (
        <div key={i} className="glass-recessed rounded-lg p-4 space-y-1">
          <div className="font-mono text-[10px] uppercase text-[var(--led-green)]">Decoded Value</div>
          <div className="font-mono text-sm font-bold break-all text-[var(--text-primary)]">{val}</div>
        </div>
      ))}
    </div>
  );
};

/* ---------------- 3. BARCODE GENERATORS (EAN-13 / UPC-A / CODE 39) ---------------- */
const EAN_L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
const EAN_G = ['0100111', '0110011', '0011011', '0100001', '0011101', '0111001', '0000101', '0010001', '0001001', '0010111'];
const EAN_R = ['1110010', '1100110', '1101100', '1000010', '1011100', '1001110', '1010000', '1000100', '1001000', '1110100'];
const EAN_PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];

const CODE39: Record<string, string> = {
  '0': 'nnnwwnwnn', '1': 'wnnwnnnnw', '2': 'nnwwnnnnw', '3': 'wnwwnnnnn', '4': 'nnnwwnnnw',
  '5': 'wnnwwnnnn', '6': 'nnwwwnnnn', '7': 'nnnwnnwnw', '8': 'wnnwnnwnn', '9': 'nnwwnnwnn',
  A: 'wnnnnwnnw', B: 'nnwnnwnnw', C: 'wnwnnwnnn', D: 'nnnnwwnnw', E: 'wnnnwwnnn',
  F: 'nnwnwwnnn', G: 'nnnnnwwnw', H: 'wnnnnwwnn', I: 'nnwnnwwnn', J: 'nnnnwwwnn',
  K: 'wnnnnnnww', L: 'nnwnnnnww', M: 'wnwnnnnwn', N: 'nnnnwnnww', O: 'wnnnwnnwn',
  P: 'nnwnwnnwn', Q: 'nnnnnnwww', R: 'wnnnnnwwn', S: 'nnwnnnwwn', T: 'nnnnwnwwn',
  U: 'wwnnnnnnw', V: 'nwwnnnnnw', W: 'wwwnnnnnn', X: 'nwnnwnnnw', Y: 'wwnnwnnnn',
  Z: 'nwwnwnnnn', '-': 'nwnnnnwnw', '.': 'wwnnnnwnn', ' ': 'nwwnnnwnn', '*': 'nwnnwnwnn',
};

function eanCheckDigit(digits12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(digits12[i]) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

function upcCheckDigit(digits11: string): number {
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += Number(digits11[i]) * (i % 2 === 0 ? 3 : 1);
  return (10 - (sum % 10)) % 10;
}

function encodeBarcodeBits(fmt: 'EAN13' | 'UPCA' | 'CODE39', raw: string): { bits: string; label: string } {
  if (fmt === 'EAN13') {
    const clean = raw.replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    const full = `${clean}${eanCheckDigit(clean)}`;
    const parity = EAN_PARITY[Number(full[0])];
    let bits = '101';
    for (let i = 1; i <= 6; i++) {
      const d = Number(full[i]);
      bits += parity[i - 1] === 'L' ? EAN_L[d] : EAN_G[d];
    }
    bits += '01010';
    for (let i = 7; i <= 12; i++) bits += EAN_R[Number(full[i])];
    bits += '101';
    return { bits, label: full };
  }
  if (fmt === 'UPCA') {
    const clean = raw.replace(/\D/g, '').padEnd(11, '0').slice(0, 11);
    const full = `${clean}${upcCheckDigit(clean)}`;
    let bits = '101';
    for (let i = 0; i < 6; i++) bits += EAN_L[Number(full[i])];
    bits += '01010';
    for (let i = 6; i < 12; i++) bits += EAN_R[Number(full[i])];
    bits += '101';
    return { bits, label: full };
  }
  // CODE39
  const chars = `*${raw.toUpperCase().replace(/[^0-9A-Z-. ]/g, '')}*`;
  let bits = '';
  for (const ch of chars) {
    const pat = CODE39[ch] ?? CODE39[' '];
    for (let i = 0; i < pat.length; i++) {
      const isBar = i % 2 === 0;
      const len = pat[i] === 'w' ? 3 : 1;
      bits += (isBar ? '1' : '0').repeat(len);
    }
    bits += '0';
  }
  return { bits, label: raw.toUpperCase() };
}

export const BarcodeGeneratorSuite: React.FC<{ defaultFmt: 'EAN13' | 'UPCA' | 'CODE39' }> = ({
  defaultFmt,
}) => {
  const [fmt, setFmt] = useState<'EAN13' | 'UPCA' | 'CODE39'>(defaultFmt);
  const [value, setValue] = useState(
    defaultFmt === 'EAN13' ? '590123412345' : defaultFmt === 'UPCA' ? '03600029145' : 'JELLYKIT-2026'
  );

  const { bits, label } = useMemo(() => encodeBarcodeBits(fmt, value), [fmt, value]);
  const barW = 2.4;
  const totalW = Math.max(180, bits.length * barW + 32);
  const svgString = useMemo(() => {
    const rects: string[] = [];
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') rects.push(`<rect x="${16 + i * barW}" y="14" width="${barW}" height="80" fill="#181817"/>`);
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="120" viewBox="0 0 ${totalW} 120"><rect width="100%" height="100%" fill="#ffffff"/>${rects.join('')}<text x="${totalW / 2}" y="110" text-anchor="middle" font-family="monospace" font-size="13" fill="#181817">${label}</text></svg>`;
  }, [bits, totalW, label]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select value={fmt} onChange={(e) => setFmt(e.target.value as typeof fmt)} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent">
          <option value="EAN13" className="bg-white dark:bg-slate-900">EAN-13 (auto check digit)</option>
          <option value="UPCA" className="bg-white dark:bg-slate-900">UPC-A (auto check digit)</option>
          <option value="CODE39" className="bg-white dark:bg-slate-900">Code 39 (Alphanumeric)</option>
        </select>
        <input type="text" value={value} onChange={(e) => setValue(e.target.value)} className="glass-recessed flex-1 min-w-[200px] rounded-md px-3.5 py-2 font-mono text-sm" />
        <button type="button" onClick={() => downloadBlob(new Blob([svgString], { type: 'image/svg+xml' }), `barcode-${label}.svg`)} className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold">
          <Download className="h-3.5 w-3.5" /> Download SVG
        </button>
      </div>
      <div className="glass-recessed rounded-xl p-6 flex justify-center overflow-x-auto bg-white">
        <img src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgString)}`} alt="Generated Barcode" />
      </div>
    </div>
  );
};

/* ---------------- 4. RANDOM GENERATORS (NUMBER, COLOR, NAME, PICKER, DICE) ---------------- */
const FIRST_NAMES = ['Ada', 'Liam', 'Maya', 'Noah', 'Zara', 'Ethan', 'Elena', 'Lucas', 'Aria', 'Kai', 'Sora', 'Nadia'];
const LAST_NAMES = ['Lovelace', 'Chen', 'Patel', 'Mercer', 'Vance', 'Kim', 'Silva', 'Moreau', 'Sato', 'Kowalski'];

export const RandomGeneratorsSuite: React.FC<{
  mode: 'number' | 'color' | 'name' | 'picker' | 'dice';
}> = ({ mode }) => {
  const [min, setMin] = useState(1);
  const [max, setMax] = useState(100);
  const [count, setCount] = useState(5);
  const [unique, setUnique] = useState(true);
  const [listText, setListText] = useState('Alice\nBob\nCharlie\nDiana\nEvan\nFiona');
  const [diceSides, setDiceSides] = useState(20);
  const [diceCount, setDiceCount] = useState(2);
  const [seed, setSeed] = useState(0);
  const [coin, setCoin] = useState<'Heads' | 'Tails'>('Heads');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const randInt = (lo: number, hi: number) => {
    const span = Math.max(1, hi - lo + 1);
    const arr = new Uint32Array(1);
    crypto.getRandomValues(arr);
    return lo + (arr[0] % span);
  };

  const colors = useMemo(() => {
    void seed;
    return Array.from({ length: 6 }, () => {
      const b = new Uint8Array(3);
      crypto.getRandomValues(b);
      const hex = `#${Array.from(b).map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
      return { hex, rgb: `rgb(${b[0]}, ${b[1]}, ${b[2]})` };
    });
  }, [seed]);

  const names = useMemo(() => {
    void seed;
    return Array.from({ length: 8 }, () => {
      const f = FIRST_NAMES[randInt(0, FIRST_NAMES.length - 1)];
      const l = LAST_NAMES[randInt(0, LAST_NAMES.length - 1)];
      return { full: `${f} ${l}`, user: `${f.toLowerCase()}.${l.toLowerCase()}${randInt(10, 99)}` };
    });
  }, [seed]);

  const picked = useMemo(() => {
    void seed;
    const items = listText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    const shuffled = [...items];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = randInt(0, i);
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled.slice(0, Math.min(count, shuffled.length));
  }, [listText, count, seed]);

  const rolls = useMemo(() => {
    void seed;
    return Array.from({ length: diceCount }, () => randInt(1, diceSides));
  }, [diceCount, diceSides, seed]);

  const nums = useMemo(() => {
    void seed;
    const lo = Math.min(min, max);
    const hi = Math.max(min, max);
    if (unique && hi - lo + 1 >= count) {
      const set = new Set<number>();
      while (set.size < count) set.add(randInt(lo, hi));
      return Array.from(set);
    }
    return Array.from({ length: count }, () => randInt(lo, hi));
  }, [min, max, count, unique, seed]);

  if (mode === 'color') {

    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Generate Random Colors
        </button>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {colors.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(c.hex);
                setCopiedIdx(i);
                setTimeout(() => setCopiedIdx(null), 1200);
              }}
              className="glass-recessed rounded-lg overflow-hidden text-left"
            >
              <div className="h-20 w-full" style={{ backgroundColor: c.hex }} />
              <div className="p-3 font-mono text-xs">
                <div className="font-bold">{copiedIdx === i ? 'Copied!' : c.hex}</div>
                <div className="text-[10px] text-[var(--text-muted)]">{c.rgb}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'name') {
    return (
      <div className="space-y-4">
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Generate Names
        </button>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {names.map((n, i) => (
            <div key={i} className="glass-recessed rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs">
              <span className="font-semibold">{n.full}</span>
              <span className="font-mono text-[var(--accent)]">@{n.user}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'picker') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label className="flex items-center gap-1.5"><span>Winners</span><input type="number" min={1} max={20} value={count} onChange={(e) => setCount(Math.max(1, Number(e.target.value)))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-center" /></label>
          <button type="button" onClick={() => setSeed((s) => s + 1)} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
            <RefreshCw className="h-3.5 w-3.5" /> Pick Random
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <textarea rows={7} value={listText} onChange={(e) => setListText(e.target.value)} className="glass-recessed rounded-lg p-3 font-mono text-xs" />
          <div className="glass-recessed rounded-lg p-4 space-y-2">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Selected</div>
            {picked.map((w, i) => (
              <div key={i} className="font-mono text-base font-bold text-[var(--accent)]">#{i + 1} {w}</div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (mode === 'dice') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={diceSides} onChange={(e) => setDiceSides(Number(e.target.value))} className="glass-pill rounded-md px-3 py-2 font-mono font-bold bg-transparent">
            {[4, 6, 8, 10, 12, 20, 100].map((d) => <option key={d} value={d} className="bg-white dark:bg-slate-900">d{d}</option>)}
          </select>
          <input type="number" min={1} max={20} value={diceCount} onChange={(e) => setDiceCount(Math.max(1, Math.min(20, Number(e.target.value))))} className="glass-recessed w-16 rounded px-2 py-2 font-mono text-center" />
          <button type="button" onClick={() => setSeed((s) => s + 1)} className="hw-primary rounded-md px-4 py-2 font-semibold">Roll Dice</button>
          <button type="button" onClick={() => setCoin(randInt(0, 1) === 0 ? 'Heads' : 'Tails')} className="glass-pill rounded-md px-4 py-2 font-semibold">
            Flip Coin ({coin})
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          {rolls.map((r, i) => (
            <div key={i} className="glass-recessed h-14 w-14 rounded-lg flex items-center justify-center font-mono text-xl font-bold text-[var(--accent)]">{r}</div>
          ))}
        </div>
        <div className="font-mono text-xs text-[var(--text-secondary)]">Total: <strong>{rolls.reduce((a, b) => a + b, 0)}</strong></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1.5"><span>Min</span><input type="number" value={min} onChange={(e) => setMin(Number(e.target.value))} className="glass-recessed w-20 rounded px-2 py-1.5 font-mono" /></label>
        <label className="flex items-center gap-1.5"><span>Max</span><input type="number" value={max} onChange={(e) => setMax(Number(e.target.value))} className="glass-recessed w-20 rounded px-2 py-1.5 font-mono" /></label>
        <label className="flex items-center gap-1.5"><span>Count</span><input type="number" min={1} max={50} value={count} onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value))))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono" /></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={unique} onChange={(e) => setUnique(e.target.checked)} /><span>Unique</span></label>
        <button type="button" onClick={() => setSeed((s) => s + 1)} className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Generate
        </button>
      </div>
      <div className="flex flex-wrap gap-2">
        {nums.map((n, i) => (
          <span key={i} className="glass-recessed rounded-lg px-4 py-2.5 font-mono text-lg font-bold text-[var(--accent)]">{n}</span>
        ))}
      </div>
    </div>
  );
};
