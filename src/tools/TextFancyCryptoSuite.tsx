import React, { useState, useMemo } from 'react';
import { Copy, Check, ShieldAlert, Lock, Unlock } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. UNICODE FANCY TEXT ENGINE ---------------- */
const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const LOWER = 'abcdefghijklmnopqrstuvwxyz';
const DIGITS = '0123456789';

function buildOffsetMap(upperStart: number, lowerStart: number, digitStart?: number, overrides: Record<string, string> = {}) {
  const map: Record<string, string> = {};
  for (let i = 0; i < 26; i++) {
    map[UPPER[i]] = String.fromCodePoint(upperStart + i);
    map[LOWER[i]] = String.fromCodePoint(lowerStart + i);
  }
  if (digitStart !== undefined) {
    for (let i = 0; i < 10; i++) map[DIGITS[i]] = String.fromCodePoint(digitStart + i);
  }
  return { ...map, ...overrides };
}

const SCRIPT_OVERRIDES: Record<string, string> = {
  B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ',
  e: 'ℯ', g: 'ℊ', o: 'ℴ',
};

const SMALL_CAPS_MAP: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ',
  j: 'ᴊ', k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ',
  s: 'ꜱ', t: 'ᴛ', u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const CIRCLED_MAP: Record<string, string> = (() => {
  const m = buildOffsetMap(0x24b6, 0x24d0);
  m['0'] = '⓪';
  for (let i = 1; i <= 9; i++) m[String(i)] = String.fromCodePoint(0x2460 + i - 1);
  return m;
})();

const NEG_CIRCLED_MAP = buildOffsetMap(0x1f150, 0x1f150);
const SQUARED_MAP = buildOffsetMap(0x1f130, 0x1f130);
const FULLWIDTH_MAP = buildOffsetMap(0xff21, 0xff41, 0xff10);

const UPSIDE_DOWN_MAP: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ı', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ', E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ',
  K: 'ʞ', L: '˥', M: 'W', N: 'N', O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '┴',
  U: '∩', V: 'Λ', W: 'M', X: 'X', Y: '⅄', Z: 'Z',
  '!': '¡', '?': '¿', '.': '˙', ',': "'",
};

const STYLES: { id: string; name: string; group: 'bold' | 'italic' | 'cursive' | 'strike' | 'small-caps' | 'bubble' | 'other'; fn: (s: string) => string }[] = [
  { id: 'bold-serif', name: 'Bold (Serif)', group: 'bold', fn: (s) => mapChars(s, buildOffsetMap(0x1d400, 0x1d41a, 0x1d7ce)) },
  { id: 'bold-sans', name: 'Bold (Sans-Serif)', group: 'bold', fn: (s) => mapChars(s, buildOffsetMap(0x1d5d4, 0x1d5ee, 0x1d7ec)) },
  { id: 'italic-sans', name: 'Italic (Sans-Serif)', group: 'italic', fn: (s) => mapChars(s, buildOffsetMap(0x1d608, 0x1d622)) },
  { id: 'italic-serif', name: 'Italic (Serif)', group: 'italic', fn: (s) => mapChars(s, buildOffsetMap(0x1d434, 0x1d44e, undefined, { h: 'ℎ' })) },
  { id: 'bold-italic', name: 'Bold Italic', group: 'italic', fn: (s) => mapChars(s, buildOffsetMap(0x1d468, 0x1d482)) },
  { id: 'script', name: 'Cursive / Script', group: 'cursive', fn: (s) => mapChars(s, buildOffsetMap(0x1d49c, 0x1d4b6, undefined, SCRIPT_OVERRIDES)) },
  { id: 'bold-script', name: 'Bold Cursive', group: 'cursive', fn: (s) => mapChars(s, buildOffsetMap(0x1d4d0, 0x1d4ea)) },
  { id: 'small-caps', name: 'Small Caps', group: 'small-caps', fn: (s) => Array.from(s).map((c) => SMALL_CAPS_MAP[c.toLowerCase()] ?? c).join('') },
  { id: 'circled', name: 'Bubble (Circled)', group: 'bubble', fn: (s) => mapChars(s, CIRCLED_MAP) },
  { id: 'neg-circled', name: 'Filled Bubble', group: 'bubble', fn: (s) => mapChars(s, NEG_CIRCLED_MAP) },
  { id: 'squared', name: 'Squared Letters', group: 'bubble', fn: (s) => mapChars(s, SQUARED_MAP) },
  { id: 'strike', name: 'Strikethrough', group: 'strike', fn: (s) => Array.from(s).map((c) => (c === ' ' ? ' ' : `${c}\u0336`)).join('') },
  { id: 'slash-strike', name: 'Slash Through', group: 'strike', fn: (s) => Array.from(s).map((c) => (c === ' ' ? ' ' : `${c}\u0338`)).join('') },
  { id: 'underline', name: 'Underline', group: 'other', fn: (s) => Array.from(s).map((c) => (c === ' ' ? ' ' : `${c}\u0332`)).join('') },
  { id: 'monospace', name: 'Monospace', group: 'other', fn: (s) => mapChars(s, buildOffsetMap(0x1d670, 0x1d68a, 0x1d7f6)) },
  { id: 'double-struck', name: 'Double-Struck', group: 'other', fn: (s) => mapChars(s, buildOffsetMap(0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' })) },
  { id: 'fraktur', name: 'Gothic / Fraktur', group: 'other', fn: (s) => mapChars(s, buildOffsetMap(0x1d504, 0x1d51e, undefined, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' })) },
  { id: 'fullwidth', name: 'Vaporwave / Fullwidth', group: 'other', fn: (s) => mapChars(s, FULLWIDTH_MAP) },
  { id: 'upside-down', name: 'Upside Down', group: 'other', fn: (s) => Array.from(s).reverse().map((c) => UPSIDE_DOWN_MAP[c] ?? c).join('') },
];

function mapChars(s: string, map: Record<string, string>): string {
  return Array.from(s)
    .map((c) => map[c] ?? c)
    .join('');
}

const REVERSE_PLAIN_MAP: Record<string, string> = (() => {
  const rev: Record<string, string> = {};
  for (const [plain, styled] of Object.entries(SMALL_CAPS_MAP)) rev[styled] = plain;
  for (const [plain, styled] of Object.entries(CIRCLED_MAP)) rev[styled] = plain;
  for (const [plain, styled] of Object.entries(NEG_CIRCLED_MAP)) rev[styled] = plain;
  for (const [plain, styled] of Object.entries(SQUARED_MAP)) rev[styled] = plain;
  for (const [plain, styled] of Object.entries(SCRIPT_OVERRIDES)) rev[styled] = plain;
  return rev;
})();

function normalizeFancyToPlain(input: string): string {
  // Strip combining marks (strikethrough, underline, etc.) and NFKD-normalize math/fullwidth letters
  const stripped = input.normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  return Array.from(stripped)
    .map((ch) => REVERSE_PLAIN_MAP[ch] ?? ch)
    .join('');
}

export type FancyToolMode =
  | 'all'
  | 'bold'
  | 'italic'
  | 'cursive'
  | 'strike'
  | 'small-caps'
  | 'bubble'
  | 'to-plain';

export const FancyTextGeneratorTool: React.FC<{ mode: FancyToolMode }> = ({ mode }) => {
  const [text, setText] = useState(
    mode === 'to-plain' ? '𝓙𝓮𝓵𝓵𝔂𝓴𝓲𝓽 Ⓒⓘⓡⓒⓛⓔⓓ & S̶t̶r̶i̶k̶e̶ sᴍᴀʟʟ ᴄᴀᴘs' : 'Jellykit Text Studio 2026'
  );
  const { copiedKey, copy } = useCopyFlag();
  const plain = useMemo(() => normalizeFancyToPlain(text), [text]);

  if (mode === 'to-plain') {
    return (
      <div className="space-y-4">
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste Unicode fancy text..."
          className="glass-recessed w-full rounded-lg p-3.5 text-sm text-[var(--text-primary)]"
        />
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Plain Text</span>
            <button type="button" onClick={() => void copy(plain, 'plain')} className="hw-primary rounded px-3 py-1 text-xs font-semibold">
              {copiedKey === 'plain' ? 'Copied' : 'Copy Plain'}
            </button>
          </div>
          <div className="font-mono text-sm text-[var(--text-primary)] break-all">{plain}</div>
        </div>
      </div>
    );
  }

  const visibleStyles = mode === 'all' ? STYLES : STYLES.filter((s) => s.group === mode);

  return (
    <div className="space-y-4">
      <textarea
        rows={3}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type text to style..."
        className="glass-recessed w-full rounded-lg p-3.5 text-sm text-[var(--text-primary)] focus:outline-none"
      />
      <div className="space-y-2">
        {visibleStyles.map((st) => {
          const out = st.fn(text);
          return (
            <div key={st.id} className="glass-recessed rounded-lg p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{st.name}</div>
                <div className="mt-0.5 text-base text-[var(--text-primary)] break-all">{out || '—'}</div>
              </div>
              <button
                type="button"
                onClick={() => void copy(out, st.id)}
                className="glass-pill shrink-0 inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
              >
                {copiedKey === st.id ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedKey === st.id ? 'Copied' : 'Copy'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ---------------- 2. TEXT REDACTOR ---------------- */
export const TextRedactorTool: React.FC = () => {
  const [text, setText] = useState(
    'Contact Alice at alice@jellykit.site or +1 (415) 555-2671.\nServer IP: 192.168.10.42 | Card: 4532-1189-0042-8812 | API key: sk_live_51abcDEF9876543210'
  );
  const [redactEmails, setRedactEmails] = useState(true);
  const [redactPhones, setRedactPhones] = useState(true);
  const [redactCards, setRedactCards] = useState(true);
  const [redactIps, setRedactIps] = useState(true);
  const [redactSecrets, setRedactSecrets] = useState(true);
  const [customTerms, setCustomTerms] = useState('Alice');
  const [maskStyle, setMaskStyle] = useState<'block' | 'label' | 'stars'>('block');
  const { copiedKey, copy } = useCopyFlag();

  const redacted = useMemo(() => {
    let out = text;
    const mask = (len: number, label: string) =>
      maskStyle === 'block' ? '█'.repeat(Math.min(14, Math.max(4, len))) : maskStyle === 'label' ? `[REDACTED:${label}]` : '***';

    if (redactEmails) out = out.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, (m) => mask(m.length, 'EMAIL'));
    if (redactCards) out = out.replace(/\b(?:\d[ -]*?){13,16}\b/g, (m) => mask(m.length, 'CARD'));
    if (redactPhones) out = out.replace(/(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}/g, (m) => mask(m.length, 'PHONE'));
    if (redactIps) out = out.replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, (m) => mask(m.length, 'IP'));
    if (redactSecrets) out = out.replace(/\b(?:sk_live_|pk_live_|ghp_|AKIA)[A-Za-z0-9_-]{8,}\b/g, (m) => mask(m.length, 'SECRET'));

    for (const term of customTerms.split(',').map((t) => t.trim()).filter(Boolean)) {
      const re = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
      out = out.replace(re, (m) => mask(m.length, 'TERM'));
    }
    return out;
  }, [text, redactEmails, redactPhones, redactCards, redactIps, redactSecrets, customTerms, maskStyle]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {[
          { label: 'Emails', val: redactEmails, set: setRedactEmails },
          { label: 'Phones', val: redactPhones, set: setRedactPhones },
          { label: 'Cards', val: redactCards, set: setRedactCards },
          { label: 'IPs', val: redactIps, set: setRedactIps },
          { label: 'API Keys', val: redactSecrets, set: setRedactSecrets },
        ].map((opt) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => opt.set(!opt.val)}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold ${opt.val ? 'hw-primary' : 'glass-pill'}`}
          >
            {opt.label}
          </button>
        ))}
        <select
          value={maskStyle}
          onChange={(e) => setMaskStyle(e.target.value as typeof maskStyle)}
          className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent"
        >
          <option value="block" className="bg-white dark:bg-slate-900">████ Blocks</option>
          <option value="label" className="bg-white dark:bg-slate-900">[REDACTED:TYPE]</option>
          <option value="stars" className="bg-white dark:bg-slate-900">*** Stars</option>
        </select>
      </div>

      <label htmlFor="redactor-custom-names" className="block space-y-1">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
          Custom Names / Terms to Redact (Comma-Separated)
        </span>
        <input
          id="redactor-custom-names"
          name="redactor-custom-names"
          aria-label="Custom names or terms to redact (comma-separated)"
          type="text"
          value={customTerms}
          onChange={(e) => setCustomTerms(e.target.value)}
          placeholder="Custom names/terms to redact (comma-separated)"
          className="glass-recessed w-full rounded-lg px-3.5 py-2 text-xs"
        />
      </label>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea rows={8} value={text} onChange={(e) => setText(e.target.value)} className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs" />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-[var(--text-muted)]">
              <ShieldAlert className="h-3.5 w-3.5 text-[var(--accent)]" /> Redacted Output
            </span>
            <button type="button" onClick={() => void copy(redacted, 'red')} className="glass-pill rounded px-2.5 py-1 text-xs font-semibold">
              {copiedKey === 'red' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="glass-recessed min-h-[178px] w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">
            {redacted}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. ENCRYPT & DECRYPT TEXT (AES-GCM + PBKDF2) ---------------- */
function bytesToB64(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
}

function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function deriveAesKey(password: string, salt: Uint8Array) {
  const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    mat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export const TextCryptoTool: React.FC<{ mode: 'encrypt' | 'decrypt' }> = ({ mode }) => {
  const [text, setText] = useState(
    mode === 'encrypt' ? 'Top secret message processed 100% locally.' : ''
  );
  const [password, setPassword] = useState('jellykit-passphrase');
  const [result, setResult] = useState('');
  const [err, setErr] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const run = async () => {
    setErr('');
    if (!password) {
      setErr('Enter a passphrase.');
      return;
    }
    try {
      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveAesKey(password, salt);
        const cipher = await crypto.subtle.encrypt(
          { name: 'AES-GCM', iv },
          key,
          new TextEncoder().encode(text)
        );
        const combined = new Uint8Array(16 + 12 + cipher.byteLength);
        combined.set(salt, 0);
        combined.set(iv, 16);
        combined.set(new Uint8Array(cipher), 28);
        setResult(`JK1:${bytesToB64(combined)}`);
      } else {
        const payload = text.trim().replace(/^JK1:/, '');
        const raw = b64ToBytes(payload);
        if (raw.length < 29) throw new Error('Invalid ciphertext payload.');
        const salt = raw.slice(0, 16);
        const iv = raw.slice(16, 28);
        const cipher = raw.slice(28);
        const key = await deriveAesKey(password, salt);
        const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher);
        setResult(new TextDecoder().decode(plain));
      }
    } catch {
      setErr(mode === 'decrypt' ? 'Decryption failed — check passphrase or ciphertext.' : 'Encryption failed.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Passphrase"
          className="glass-recessed flex-1 min-w-[200px] rounded-lg px-3.5 py-2.5 font-mono text-xs"
        />
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-lg px-4 py-2.5 text-xs font-semibold"
        >
          {mode === 'encrypt' ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          {mode === 'encrypt' ? 'Encrypt (AES-256-GCM)' : 'Decrypt'}
        </button>
      </div>

      <textarea
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={mode === 'encrypt' ? 'Plaintext message...' : 'Paste JK1:... encrypted Base64 payload...'}
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)]"
      />

      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}

      {result && (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {mode === 'encrypt' ? 'Encrypted Base64 Payload' : 'Decrypted Message'}
            </span>
            <button type="button" onClick={() => void copy(result, 'cry')} className="text-xs font-semibold text-[var(--accent)]">
              {copiedKey === 'cry' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">{result}</pre>
        </div>
      )}
    </div>
  );
};
