import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, RefreshCw, AlertTriangle } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. PASSPHRASE GENERATOR ---------------- */
const WORDS = (
  'acorn amber anchor apple apron arrow atlas attic audio badge maple baker banjo basin beach berry birch blade blink bloom board boat bolt bonus booth brake bread brick brief bright brisk broad brook brown brush bucket buddy bugle cabin cable cactus cage camel canal candy canoe canyon cape card cargo cedar chain chair chalk champ charm chart chase cheek cherry chess chest chief chill chime chip choir chord cider cinder circle civic claim clamp clang spark clasp clean clear clerk cliff climb clock cloth cloud clover clown coach coast cobra cocoa comet comic coral cosmic couch cough count court cover craft crane crash crate craze cream creek crest crisp cross crowd crown crumb crush crust cubic curve cycle cyber daisy dance danger dapper darts dash dawn deal dear deck decoy deep deer delta demo denim dense depot depth derby desk dial diary dice digit diner dinghy disco ditch diver dizzy dock dodge dolphin dome donor donut double dove dozen draft dragon drain drama drape drawn dream dress drift drill drink drive drone drop drum duck duel duet dune dusk dust duty dwarf eagle early earth easel east echo edge editor effort eight elbow elder elite ember emerald emit empty endive engine enjoy enter entry envoy equal erase error essay ethos evade event every exact exam excel exile exist exit exotic expand expect expert extra fable facet fact fade fail faint fair fairy faith falcon false fame fancy fang farm fast fatal favor feast feather feature federal fee feel feline fellow felt fence fern ferry fetch fever fiber field fiesta fifth fifty fight figure file film filter final find fine finger finish finite fire firm first fiscal fish fit five fix fizz flag flame flank flare flash flask flat flavor flax fleet flesh flick flight flint flip float flock flood floor flora floss flour flow fluid fluke flush flute foam focus fog foil fold folk follow fond font food fool foot force ford forest forge fork form fort forth forum fossil foster found four fox frame frank fraud freak free fresh friction friend fringe frog front frost frown frozen fruit fuel full fume fun fund funny fury fuse future'
).split(' ');

function cryptoRandInt(maxExclusive: number): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % maxExclusive;
}

export const PassphraseGeneratorTool: React.FC = () => {
  const [wordCount, setWordCount] = useState(6);
  const [separator, setSeparator] = useState('-');
  const [capitalize, setCapitalize] = useState(true);
  const [addDigit, setAddDigit] = useState(true);
  const [batchSize, setBatchSize] = useState(5);
  const [list, setList] = useState<string[]>([]);
  const { copiedKey, copy } = useCopyFlag();

  const makeOne = () => {
    const chosen: string[] = [];
    const digitTarget = addDigit ? cryptoRandInt(wordCount) : -1;
    for (let i = 0; i < wordCount; i++) {
      let w = WORDS[cryptoRandInt(WORDS.length)];
      if (capitalize) w = w[0].toUpperCase() + w.slice(1);
      if (i === digitTarget) w += String(cryptoRandInt(10));
      chosen.push(w);
    }
    return chosen.join(separator);
  };

  const regenerate = () => {
    setList(Array.from({ length: batchSize }, makeOne));
  };

  useEffect(() => {
    regenerate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wordCount, separator, capitalize, addDigit, batchSize]);

  const entropyBits = Math.round(
    wordCount * Math.log2(WORDS.length) + (addDigit ? Math.log2(wordCount * 10) : 0)
  );
  const primary = list[0] ?? '';

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="font-mono text-base sm:text-lg font-bold break-all text-[var(--text-primary)]">
            {primary}
          </div>
          <div className="font-mono text-[11px] text-[var(--led-green)]">
            ~{entropyBits} bits of entropy · {WORDS.length}-word list
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={regenerate} className="glass-pill rounded-md p-2" aria-label="Regenerate">
            <RefreshCw className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => void copy(primary, 'pp0')} className="hw-primary inline-flex items-center gap-1 rounded-md px-3.5 py-2 text-xs font-semibold">
            {copiedKey === 'pp0' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedKey === 'pp0' ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <label className="glass-recessed rounded-lg p-3 space-y-1">
          <div className="flex justify-between"><span>Words</span><span className="font-mono font-bold">{wordCount}</span></div>
          <input type="range" min={3} max={12} value={wordCount} onChange={(e) => setWordCount(Number(e.target.value))} className="w-full" />
        </label>
        <label className="glass-recessed rounded-lg p-3 space-y-1">
          <span>Separator</span>
          <input type="text" value={separator} maxLength={3} onChange={(e) => setSeparator(e.target.value)} className="glass-panel w-full rounded px-2.5 py-1 font-mono" />
        </label>
        <div className="glass-recessed rounded-lg p-3 space-y-1.5">
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={capitalize} onChange={(e) => setCapitalize(e.target.checked)} /><span>Capitalize words</span></label>
          <label className="flex items-center gap-2 cursor-pointer"><input type="checkbox" checked={addDigit} onChange={(e) => setAddDigit(e.target.checked)} /><span>Include a digit</span></label>
        </div>
        <label className="glass-recessed rounded-lg p-3 space-y-1">
          <span>Count</span>
          <input type="number" min={1} max={25} value={batchSize} onChange={(e) => setBatchSize(Math.max(1, Math.min(25, Number(e.target.value))))} className="glass-panel w-full rounded px-2.5 py-1 font-mono" />
        </label>
      </div>

      {list.length > 1 && (
        <div className="glass-recessed rounded-lg p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">More Passphrases</span>
            <button type="button" onClick={() => void copy(list.join('\n'), 'ppall')} className="text-xs font-semibold text-[var(--accent)]">
              {copiedKey === 'ppall' ? 'Copied All' : 'Copy All'}
            </button>
          </div>
          {list.slice(1).map((p, i) => (
            <div key={i} className="flex items-center justify-between gap-2 font-mono text-xs py-1 border-t border-[var(--hairline)]">
              <span className="break-all">{p}</span>
              <button type="button" onClick={() => void copy(p, `pp-${i}`)} className="shrink-0 text-[var(--accent)] font-semibold">
                {copiedKey === `pp-${i}` ? 'Copied' : 'Copy'}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. TOKEN INSPECTOR (OFFLINE JWT CLAIMS & EXPIRY) ---------------- */
const SAMPLE_TOKEN =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQ2MyIsIm5hbWUiOiJKZWxseWtpdCIsImlhdCI6MTczMzgwMDAwMCwiZXhwIjoxODkzNDU2MDAwfQ.signature_not_verified';

function decodeB64UrlJson(seg: string): Record<string, unknown> {
  const padded = seg.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((seg.length + 3) % 4);
  const bin = atob(padded);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

export const TokenInspectorTool: React.FC = () => {
  const [token, setToken] = useState(SAMPLE_TOKEN);

  const parsed = useMemo(() => {
    const parts = token.trim().split('.');
    if (!token.trim()) return { empty: true as const };
    if (parts.length !== 3) return { empty: false as const, ok: false as const, error: 'Token must have 3 dot-separated parts.' };
    try {
      const header = decodeB64UrlJson(parts[0]);
      const payload = decodeB64UrlJson(parts[1]);
      const exp = typeof payload.exp === 'number' ? payload.exp : null;
      const iat = typeof payload.iat === 'number' ? payload.iat : null;
      const expired = exp !== null ? exp * 1000 < Date.now() : null;
      return { empty: false as const, ok: true as const, header, payload, exp, iat, expired };
    } catch {
      return { empty: false as const, ok: false as const, error: 'Failed to decode Base64URL JSON segments.' };
    }
  }, [token]);

  return (
    <div className="space-y-4">
      <div className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-800 dark:text-amber-300">
        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
        <span>
          Decoding does not verify the signature. Only trust a JWT after your server verifies its signature. This token never leaves your browser.
        </span>
      </div>

      <div className="flex gap-2">
        <button type="button" onClick={() => setToken(SAMPLE_TOKEN)} className="glass-pill rounded px-3 py-1.5 text-xs font-semibold">Sample</button>
        <button type="button" onClick={() => setToken('')} className="glass-pill rounded px-3 py-1.5 text-xs font-semibold">Clear</button>
      </div>

      <textarea
        rows={4}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="eyJhbGciOi..."
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs break-all text-[var(--text-primary)]"
      />

      {!parsed.empty && !parsed.ok && (
        <div className="text-xs font-mono text-rose-500">{parsed.error}</div>
      )}

      {!parsed.empty && parsed.ok && (
        <div className="space-y-3">
          {parsed.exp !== null && (
            <div className={`rounded-lg px-3.5 py-2 font-mono text-xs font-semibold ${parsed.expired ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300' : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'}`}>
              {parsed.expired ? 'EXPIRED' : 'NOT EXPIRED'} · exp: {new Date(parsed.exp * 1000).toISOString()}
              {parsed.iat ? ` · iat: ${new Date(parsed.iat * 1000).toISOString()}` : ''}
            </div>
          )}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">Header</div>
              <pre className="font-mono text-xs overflow-x-auto">{JSON.stringify(parsed.header, null, 2)}</pre>
            </div>
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)] mb-1">Payload</div>
              <pre className="font-mono text-xs overflow-x-auto">{JSON.stringify(parsed.payload, null, 2)}</pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 3. RANDOM HEX, RANDOM BASE64/KEY & PIN GENERATORS ---------------- */
export const RandomHexTool: React.FC = () => {
  const [byteLen, setByteLen] = useState(16);
  const [count, setCount] = useState(5);
  const [upper, setUpper] = useState(false);
  const [sep, setSep] = useState<'none' | 'space' | 'colon'>('none');
  const [items, setItems] = useState<string[]>([]);
  const { copiedKey, copy } = useCopyFlag();

  const gen = () => {
    const out = Array.from({ length: count }, () => {
      const b = new Uint8Array(byteLen);
      crypto.getRandomValues(b);
      const parts = Array.from(b).map((v) => v.toString(16).padStart(2, '0'));
      let s = parts.join(sep === 'space' ? ' ' : sep === 'colon' ? ':' : '');
      if (upper) s = s.toUpperCase();
      return s;
    });
    setItems(out);
  };

  useEffect(() => {
    gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byteLen, count, upper, sep]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5 text-xs">
        <label className="flex items-center gap-1.5"><span>Bytes</span><input type="number" min={1} max={128} value={byteLen} onChange={(e) => setByteLen(Math.max(1, Math.min(128, Number(e.target.value))))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-center" /></label>
        <label className="flex items-center gap-1.5"><span>Count</span><input type="number" min={1} max={25} value={count} onChange={(e) => setCount(Math.max(1, Math.min(25, Number(e.target.value))))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-center" /></label>
        <select value={sep} onChange={(e) => setSep(e.target.value as typeof sep)} className="glass-pill rounded px-2.5 py-1.5 font-semibold bg-transparent">
          <option value="none" className="bg-white dark:bg-slate-900">Continuous</option>
          <option value="space" className="bg-white dark:bg-slate-900">Space-separated</option>
          <option value="colon" className="bg-white dark:bg-slate-900">Colon-separated</option>
        </select>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} /><span>UPPERCASE</span></label>
        <button type="button" onClick={gen} className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-3.5 py-2 font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Regenerate
        </button>
      </div>
      <div className="space-y-1.5">
        {items.map((h, i) => (
          <div key={i} className="glass-recessed rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2 font-mono text-xs">
            <span className="break-all">{h}</span>
            <button type="button" onClick={() => void copy(h, `hx-${i}`)} className="shrink-0 text-[var(--accent)] font-semibold">
              {copiedKey === `hx-${i}` ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const RandomBase64KeyTool: React.FC = () => {
  const [byteLen, setByteLen] = useState(32);
  const [bytes, setBytes] = useState<Uint8Array>(() => new Uint8Array(32));
  const { copiedKey, copy } = useCopyFlag();

  const regenerate = (len = byteLen) => {
    const b = new Uint8Array(len);
    crypto.getRandomValues(b);
    setBytes(b);
  };

  useEffect(() => {
    regenerate(byteLen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [byteLen]);

  const hex = Array.from(bytes).map((v) => v.toString(16).padStart(2, '0')).join('');
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin);
  const b64url = b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[16, 24, 32, 64].map((n) => (
          <button key={n} type="button" onClick={() => setByteLen(n)} className={`rounded px-3 py-1.5 font-mono font-semibold ${byteLen === n ? 'hw-primary' : 'glass-pill'}`}>
            {n * 8}-bit ({n}B)
          </button>
        ))}
        <button type="button" onClick={() => regenerate()} className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-3.5 py-2 font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> New Bytes
        </button>
      </div>
      {[
        { label: 'Hexadecimal', val: hex, key: 'hex' },
        { label: 'Base64', val: b64, key: 'b64' },
        { label: 'Base64URL (URL/JWT safe)', val: b64url, key: 'b64url' },
      ].map((row) => (
        <div key={row.key} className="glass-recessed rounded-lg p-3.5 space-y-1">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{row.label}</span>
            <button type="button" onClick={() => void copy(row.val, row.key)} className="text-xs font-semibold text-[var(--accent)]">
              {copiedKey === row.key ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="font-mono text-xs break-all">{row.val}</div>
        </div>
      ))}
    </div>
  );
};

export const PinGeneratorTool: React.FC = () => {
  const [digits, setDigits] = useState(6);
  const [count, setCount] = useState(6);
  const [noSequential, setNoSequential] = useState(true);
  const [pins, setPins] = useState<string[]>([]);
  const { copiedKey, copy } = useCopyFlag();

  const gen = () => {
    const list: string[] = [];
    let guard = 0;
    while (list.length < count && guard < 500) {
      guard++;
      const pin = Array.from({ length: digits }, () => cryptoRandInt(10)).join('');
      if (noSequential) {
        const allSame = new Set(pin).size === 1;
        let sequential = true;
        for (let i = 1; i < pin.length; i++) {
          if (Math.abs(Number(pin[i]) - Number(pin[i - 1])) !== 1) {
            sequential = false;
            break;
          }
        }
        if (allSame || sequential) continue;
      }
      list.push(pin);
    }
    setPins(list);
  };

  useEffect(() => {
    gen();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [digits, count, noSequential]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        {[4, 6, 8, 12].map((d) => (
          <button key={d} type="button" onClick={() => setDigits(d)} className={`rounded px-3 py-1.5 font-mono font-semibold ${digits === d ? 'hw-primary' : 'glass-pill'}`}>
            {d}-digit
          </button>
        ))}
        <label className="flex items-center gap-1.5"><span>Count</span><input type="number" min={1} max={24} value={count} onChange={(e) => setCount(Math.max(1, Math.min(24, Number(e.target.value))))} className="glass-recessed w-16 rounded px-2 py-1.5 font-mono text-center" /></label>
        <label className="flex items-center gap-1.5 cursor-pointer"><input type="checkbox" checked={noSequential} onChange={(e) => setNoSequential(e.target.checked)} /><span>Avoid repeating / sequential</span></label>
        <button type="button" onClick={gen} className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-3.5 py-2 font-semibold">
          <RefreshCw className="h-3.5 w-3.5" /> Regenerate
        </button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {pins.map((p, i) => (
          <button
            key={i}
            type="button"
            onClick={() => void copy(p, `pin-${i}`)}
            className="glass-recessed rounded-lg p-3.5 flex items-center justify-between font-mono text-base font-bold"
          >
            <span className="tracking-widest">{p}</span>
            <span className="text-[11px] text-[var(--accent)]">{copiedKey === `pin-${i}` ? 'Copied' : 'Copy'}</span>
          </button>
        ))}
      </div>
    </div>
  );
};
