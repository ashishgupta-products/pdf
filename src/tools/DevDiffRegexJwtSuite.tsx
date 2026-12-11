import React, { useState, useEffect, useMemo } from 'react';
import QRCode from 'qrcode';
import { Copy, Check, RefreshCw, Download, ShieldCheck, AlertTriangle } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';

/* ---------------- SHARED HELPERS ---------------- */
function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const arr = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function arrayBufferToPem(buf: ArrayBuffer, label: string): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  const b64 = btoa(bin);
  const lines = b64.match(/.{1,64}/g)?.join('\n') ?? b64;
  return `-----BEGIN ${label}-----\n${lines}\n-----END ${label}-----`;
}

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. REGEX PATTERNS LIBRARY ---------------- */
const REGEX_PRESETS = [
  { name: 'Email address', category: 'Identity', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', sample: 'hello@jellykit.site' },
  { name: 'HTTP / HTTPS URL', category: 'Web', pattern: 'https?:\\/\\/[\\w.-]+(?:\\.[\\w\\.-]+)+[\\w\\-._~:/?#[\\]@!$&\'()*+,;=.]*', sample: 'https://jellykit.site/developer/?tab=all' },
  { name: 'UUID (v1–v7)', category: 'IDs', pattern: '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-7][0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}', sample: '550e8400-e29b-41d4-a716-446655440000' },
  { name: 'IPv4 Address', category: 'Network', pattern: '\\b(?:(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\.){3}(?:25[0-5]|2[0-4]\\d|[01]?\\d\\d?)\\b', sample: '192.168.1.42' },
  { name: 'Semantic Version (SemVer)', category: 'Dev', pattern: '^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)(?:-((?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\\.(?:0|[1-9]\\d*|\\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\\+([0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*))?$', sample: '2.4.1-beta.2+build.18' },
  { name: 'ISO 8601 Date (YYYY-MM-DD)', category: 'Dates', pattern: '\\b\\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\\d|3[01])\\b', sample: '2026-12-11' },
  { name: 'Hex Color (#RGB / #RRGGBB)', category: 'CSS', pattern: '#(?:[0-9a-fA-F]{3}){1,2}\\b', sample: '#eb5219 #fff' },
  { name: 'JWT Compact Token', category: 'Auth', pattern: 'eyJ[A-Za-z0-9_-]+\\.eyJ[A-Za-z0-9_-]+\\.[A-Za-z0-9_-]+', sample: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.signature' },
  { name: 'URL Slug', category: 'Web', pattern: '^[a-z0-9]+(?:-[a-z0-9]+)*$', sample: 'developer-tools-guide' },
  { name: 'MAC Address', category: 'Network', pattern: '([0-9A-Fa-f]{2}[:-]){5}([0-9A-Fa-f]{2})', sample: '00:1A:2B:3C:4D:5E' },
  { name: 'International Phone (E.164)', category: 'Identity', pattern: '^\\+[1-9]\\d{1,14}$', sample: '+14155552671' },
  { name: 'HTML Tag', category: 'Web', pattern: '<([a-z][a-z0-9]*)\\b[^>]*>(.*?)<\\/\\1>', sample: '<span class="pill">Live</span>' },
];

export const RegexLibraryTool: React.FC = () => {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(REGEX_PRESETS[0]);
  const [testText, setTestText] = useState(REGEX_PRESETS[0].sample);
  const { copiedKey, copy } = useCopyFlag();

  const filtered = REGEX_PRESETS.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  const matches = useMemo(() => {
    try {
      const re = new RegExp(active.pattern, 'g');
      return testText.match(re) ?? [];
    } catch {
      return [];
    }
  }, [active.pattern, testText]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 space-y-2.5">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter patterns (email, uuid, ipv4, semver)..."
            className="glass-recessed w-full rounded-lg px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
          />
          <div className="max-h-[360px] overflow-y-auto space-y-1.5 pr-1">
            {filtered.map((item) => (
              <button
                key={item.name}
                type="button"
                onClick={() => {
                  setActive(item);
                  setTestText(item.sample);
                }}
                className={`w-full rounded-md px-3 py-2 text-left transition ${
                  active.name === item.name
                    ? 'hw-primary'
                    : 'glass-pill text-[var(--text-primary)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>{item.name}</span>
                  <span className="font-mono text-[10px] opacity-75">{item.category}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="glass-recessed rounded-lg p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
                {active.name}
              </span>
              <button
                type="button"
                onClick={() => void copy(active.pattern, 'pat')}
                className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold"
              >
                {copiedKey === 'pat' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'pat' ? 'Copied' : 'Copy Regex'}
              </button>
            </div>
            <pre className="font-mono text-xs text-[var(--text-primary)] break-all whitespace-pre-wrap">
              /{active.pattern}/g
            </pre>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[var(--text-secondary)]">Quick Test</span>
              <span className="font-mono text-[11px] text-[var(--accent)]">
                {matches.length} match{matches.length === 1 ? '' : 'es'}
              </span>
            </div>
            <textarea
              rows={5}
              value={testText}
              onChange={(e) => setTestText(e.target.value)}
              className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 2. REGEX UTILITIES (ESCAPE / SPLIT / EXTRACT) ---------------- */
export const RegexUtilTool: React.FC<{ mode: 'escape' | 'splitter' | 'extractor' }> = ({ mode }) => {
  const [text, setText] = useState(
    mode === 'escape'
      ? 'https://jellykit.site/tools?q=price($10.00)+[v2]'
      : 'user_1: alice@example.com\nuser_2: bob@jellykit.site\nuser_3: carol@dev.io'
  );
  const [pattern, setPattern] = useState(
    mode === 'splitter' ? '[:,\\n]+' : '([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+\\.[a-zA-Z]{2,})'
  );
  const [flags, setFlags] = useState('g');
  const [groupIndex, setGroupIndex] = useState(0);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    if (mode === 'escape') {
      return { ok: true as const, value: text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') };
    }
    try {
      const re = new RegExp(pattern, flags.includes('g') ? flags : `${flags}g`);
      if (mode === 'splitter') {
        return { ok: true as const, value: text.split(re).filter(Boolean).join('\n') };
      }
      const list: string[] = [];
      let m: RegExpExecArray | null;
      while ((m = re.exec(text)) !== null) {
        list.push(m[groupIndex] ?? '');
        if (m[0] === '') re.lastIndex++;
        if (list.length > 500) break;
      }
      return { ok: true as const, value: list.join('\n') };
    } catch (e) {
      return { ok: false as const, value: e instanceof Error ? e.message : 'Invalid pattern' };
    }
  }, [mode, text, pattern, flags, groupIndex]);

  return (
    <div className="space-y-4">
      {mode !== 'escape' && (
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            placeholder="Regular expression"
            className="glass-recessed flex-1 min-w-[220px] rounded-lg px-3.5 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
          <input
            type="text"
            value={flags}
            onChange={(e) => setFlags(e.target.value)}
            className="glass-pill w-16 rounded-lg px-3 py-2 text-center font-mono text-xs"
          />
          {mode === 'extractor' && (
            <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <span>Group #</span>
              <input
                type="number"
                min={0}
                max={9}
                value={groupIndex}
                onChange={(e) => setGroupIndex(Number(e.target.value))}
                className="glass-recessed w-14 rounded-lg px-2 py-1.5 font-mono text-xs text-center"
              />
            </label>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Output</span>
            <button
              type="button"
              onClick={() => void copy(output.value, 'out')}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold"
            >
              {copiedKey === 'out' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'out' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre
            className={`glass-recessed min-h-[196px] w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all ${
              output.ok ? 'text-[var(--text-primary)]' : 'text-rose-500'
            }`}
          >
            {output.value}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. DIFF CHECKER ---------------- */
interface DiffRow {
  type: 'same' | 'add' | 'del';
  leftLine?: number;
  rightLine?: number;
  text: string;
}

function computeLineDiff(leftText: string, rightText: string): DiffRow[] {
  const a = leftText.split(/\r?\n/);
  const b = rightText.split(/\r?\n/);
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const rows: DiffRow[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      rows.push({ type: 'same', leftLine: i + 1, rightLine: j + 1, text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      rows.push({ type: 'del', leftLine: i + 1, text: a[i] });
      i++;
    } else {
      rows.push({ type: 'add', rightLine: j + 1, text: b[j] });
      j++;
    }
  }
  while (i < m) rows.push({ type: 'del', leftLine: i + 1, text: a[i++] });
  while (j < n) rows.push({ type: 'add', rightLine: j + 1, text: b[j++] });
  return rows;
}

export const DiffCheckerTool: React.FC = () => {
  const [left, setLeft] = useState(
    '{\n  "name": "jellykit",\n  "version": "1.0.0",\n  "uploads": false,\n  "tools": 99\n}'
  );
  const [right, setRight] = useState(
    '{\n  "name": "jellykit",\n  "version": "2.0.0",\n  "uploads": false,\n  "localOnly": true,\n  "tools": 134\n}'
  );
  const [ignoreWs, setIgnoreWs] = useState(false);

  const rows = useMemo(() => {
    const l = ignoreWs ? left.split(/\r?\n/).map((s) => s.trim()).join('\n') : left;
    const r = ignoreWs ? right.split(/\r?\n/).map((s) => s.trim()).join('\n') : right;
    return computeLineDiff(l, r);
  }, [left, right, ignoreWs]);

  const stats = useMemo(
    () => ({
      added: rows.filter((r) => r.type === 'add').length,
      removed: rows.filter((r) => r.type === 'del').length,
      same: rows.filter((r) => r.type === 'same').length,
    }),
    [rows]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-mono text-xs">
          <span className="rounded bg-emerald-500/15 px-2.5 py-1 text-emerald-700 dark:text-emerald-300">
            +{stats.added} added
          </span>
          <span className="rounded bg-rose-500/15 px-2.5 py-1 text-rose-700 dark:text-rose-300">
            -{stats.removed} removed
          </span>
          <span className="text-[var(--text-muted)]">{stats.same} unchanged</span>
        </div>
        <button
          type="button"
          onClick={() => setIgnoreWs((v) => !v)}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
            ignoreWs ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
          }`}
        >
          {ignoreWs ? 'Ignoring Whitespace' : 'Ignore Whitespace'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Original</span>
          <textarea
            rows={8}
            value={left}
            onChange={(e) => setLeft(e.target.value)}
            className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Modified</span>
          <textarea
            rows={8}
            value={right}
            onChange={(e) => setRight(e.target.value)}
            className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
        </label>
      </div>

      <div className="glass-recessed rounded-lg overflow-hidden divide-y divide-[var(--hairline)]">
        {rows.map((row, idx) => (
          <div
            key={idx}
            className={`flex items-start gap-3 px-3 py-1 font-mono text-xs ${
              row.type === 'add'
                ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                : row.type === 'del'
                  ? 'bg-rose-500/12 text-rose-700 dark:text-rose-300'
                  : 'text-[var(--text-secondary)]'
            }`}
          >
            <span className="w-8 shrink-0 text-right opacity-50 select-none">
              {row.leftLine ?? ''}
            </span>
            <span className="w-8 shrink-0 text-right opacity-50 select-none">
              {row.rightLine ?? ''}
            </span>
            <span className="w-3 shrink-0 font-bold select-none">
              {row.type === 'add' ? '+' : row.type === 'del' ? '-' : ' '}
            </span>
            <span className="whitespace-pre-wrap break-all flex-1">{row.text || ' '}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 4. JWT DECODER & GENERATOR ---------------- */
const SAMPLE_JWT =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzQ2MyIsIm5hbWUiOiJKZWxseWtpdCIsInJvbGUiOiJkZXZlbG9wZXIiLCJpYXQiOjE3MzM5MDAwMDB9.dummysignature';

export const JwtDecoderTool: React.FC = () => {
  const [token, setToken] = useState(SAMPLE_JWT);
  const [secret, setSecret] = useState('my-256-bit-secret');
  const [sigValid, setSigValid] = useState<'none' | 'valid' | 'invalid' | 'unsupported'>('none');

  const decoded = useMemo(() => {
    const parts = token.trim().split('.');
    if (parts.length !== 3) return { ok: false as const, error: 'JWT must have 3 dot-separated segments.' };
    try {
      const dec = new TextDecoder();
      const header = JSON.parse(dec.decode(fromBase64Url(parts[0]))) as Record<string, unknown>;
      const payload = JSON.parse(dec.decode(fromBase64Url(parts[1]))) as Record<string, unknown>;
      return { ok: true as const, header, payload, signingInput: `${parts[0]}.${parts[1]}`, sig: parts[2] };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Failed to decode Base64URL JSON.' };
    }
  }, [token]);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!decoded.ok || !secret.trim()) {
        if (active) setSigValid('none');
        return;
      }
      const alg = String(decoded.header.alg || '');
      const hashMap: Record<string, string> = {
        HS256: 'SHA-256',
        HS384: 'SHA-384',
        HS512: 'SHA-512',
      };
      const hash = hashMap[alg];
      if (!hash) {
        if (active) setSigValid('unsupported');
        return;
      }
      try {
        const key = await crypto.subtle.importKey(
          'raw',
          new TextEncoder().encode(secret),
          { name: 'HMAC', hash },
          false,
          ['verify']
        );
        const ok = await crypto.subtle.verify(
          'HMAC',
          key,
          fromBase64Url(decoded.sig),
          new TextEncoder().encode(decoded.signingInput)
        );
        if (active) setSigValid(ok ? 'valid' : 'invalid');
      } catch {
        if (active) setSigValid('invalid');
      }
    };
    void verify();
    return () => {
      active = false;
    };
  }, [decoded, secret]);

  return (
    <div className="space-y-4">
      <textarea
        rows={4}
        value={token}
        onChange={(e) => setToken(e.target.value)}
        placeholder="Paste JWT (header.payload.signature)..."
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] break-all focus:outline-none"
      />

      {!decoded.ok ? (
        <div className="rounded-lg bg-rose-500/15 border border-rose-500/30 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-300 font-mono">
          {decoded.error}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <div className="glass-recessed rounded-lg p-4 space-y-1.5">
              <div className="font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                Header ({String(decoded.header.alg ?? 'unknown')})
              </div>
              <pre className="font-mono text-xs text-[var(--text-primary)] overflow-x-auto">
                {JSON.stringify(decoded.header, null, 2)}
              </pre>
            </div>
            <div className="glass-recessed rounded-lg p-4 space-y-1.5">
              <div className="font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                Payload Claims
              </div>
              <pre className="font-mono text-xs text-[var(--text-primary)] overflow-x-auto">
                {JSON.stringify(decoded.payload, null, 2)}
              </pre>
            </div>
          </div>

          <div className="glass-recessed rounded-lg p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <input
              type="text"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              placeholder="HMAC secret to verify HS256/384/512..."
              className="glass-panel flex-1 rounded-md px-3 py-2 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
            />
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                sigValid === 'valid'
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : sigValid === 'invalid'
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
                    : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
              }`}
            >
              {sigValid === 'valid' ? (
                <ShieldCheck className="h-3.5 w-3.5" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" />
              )}
              {sigValid === 'valid'
                ? 'HMAC Signature Verified'
                : sigValid === 'invalid'
                  ? 'Invalid Signature'
                  : sigValid === 'unsupported'
                    ? 'Asymmetric alg (decode only)'
                    : 'Enter secret to verify'}
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export const JwtGeneratorTool: React.FC = () => {
  const [alg, setAlg] = useState<'HS256' | 'HS384' | 'HS512' | 'RS256' | 'PS256' | 'ES256' | 'EdDSA'>('HS256');
  const [payloadText, setPayloadText] = useState(
    JSON.stringify({ sub: 'user_42', name: 'Jellykit', iat: Math.floor(Date.now() / 1000) }, null, 2)
  );
  const [secret, setSecret] = useState('super-secret-signing-key');
  const [jwt, setJwt] = useState('');
  const [pubPem, setPubPem] = useState('');
  const [err, setErr] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const signJwt = async () => {
    setErr('');
    setPubPem('');
    try {
      const payload = JSON.parse(payloadText) as unknown;
      const enc = new TextEncoder();
      const headerB64 = toBase64Url(enc.encode(JSON.stringify({ alg, typ: 'JWT' })));
      const payloadB64 = toBase64Url(enc.encode(JSON.stringify(payload)));
      const signingInput = `${headerB64}.${payloadB64}`;

      if (alg.startsWith('HS')) {
        const hash = alg === 'HS256' ? 'SHA-256' : alg === 'HS384' ? 'SHA-384' : 'SHA-512';
        const key = await crypto.subtle.importKey(
          'raw',
          enc.encode(secret),
          { name: 'HMAC', hash },
          false,
          ['sign']
        );
        const sig = await crypto.subtle.sign('HMAC', key, enc.encode(signingInput));
        setJwt(`${signingInput}.${toBase64Url(new Uint8Array(sig))}`);
        return;
      }

      let kp: CryptoKeyPair;
      let signAlg: AlgorithmIdentifier | RsaPssParams | EcdsaParams;
      if (alg === 'RS256') {
        kp = await crypto.subtle.generateKey(
          { name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
          true,
          ['sign', 'verify']
        );
        signAlg = 'RSASSA-PKCS1-v1_5';
      } else if (alg === 'PS256') {
        kp = await crypto.subtle.generateKey(
          { name: 'RSA-PSS', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
          true,
          ['sign', 'verify']
        );
        signAlg = { name: 'RSA-PSS', saltLength: 32 };
      } else if (alg === 'ES256') {
        kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
        signAlg = { name: 'ECDSA', hash: 'SHA-256' };
      } else {
        kp = (await crypto.subtle.generateKey({ name: 'Ed25519' } as AlgorithmIdentifier, true, ['sign', 'verify'])) as CryptoKeyPair;
        signAlg = 'Ed25519';
      }

      const sig = await crypto.subtle.sign(signAlg, kp.privateKey, enc.encode(signingInput));
      const spki = await crypto.subtle.exportKey('spki', kp.publicKey);
      setPubPem(arrayBufferToPem(spki, 'PUBLIC KEY'));
      setJwt(`${signingInput}.${toBase64Url(new Uint8Array(sig))}`);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Signing failed');
    }
  };

  useEffect(() => {
    void signJwt();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={alg}
          onChange={(e) => setAlg(e.target.value as typeof alg)}
          className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent"
        >
          {(['HS256', 'HS384', 'HS512', 'RS256', 'PS256', 'ES256', 'EdDSA'] as const).map((a) => (
            <option key={a} value={a} className="bg-white dark:bg-slate-900">
              {a}
            </option>
          ))}
        </select>
        {alg.startsWith('HS') && (
          <input
            type="text"
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder="HMAC Secret"
            className="glass-recessed flex-1 min-w-[200px] rounded-md px-3 py-2 font-mono text-xs"
          />
        )}
        <button type="button" onClick={() => void signJwt()} className="hw-primary rounded-md px-4 py-2 text-xs font-semibold">
          Sign JWT
        </button>
      </div>

      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}

      <textarea
        rows={6}
        value={payloadText}
        onChange={(e) => setPayloadText(e.target.value)}
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />

      {jwt && (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Signed Token</span>
            <button
              type="button"
              onClick={() => void copy(jwt, 'jwt')}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-[11px] font-semibold"
            >
              {copiedKey === 'jwt' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'jwt' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="font-mono text-xs break-all text-[var(--text-primary)]">{jwt}</div>
        </div>
      )}

      {pubPem && (
        <pre className="glass-recessed rounded-lg p-3.5 font-mono text-[11px] text-[var(--text-secondary)] overflow-x-auto">
          {pubPem}
        </pre>
      )}
    </div>
  );
};

/* ---------------- 5. HASH & FILE CHECKSUM TOOLS ---------------- */
export const HashGeneratorTool: React.FC = () => {
  const [text, setText] = useState('Jellykit — zero server uploads.');
  const [hmacKey, setHmacKey] = useState('');
  const [digests, setDigests] = useState<Record<string, string>>({});
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    let active = true;
    const run = async () => {
      const data = new TextEncoder().encode(text);
      const algos = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512'] as const;
      const out: Record<string, string> = {};
      for (const algo of algos) {
        if (hmacKey) {
          const k = await crypto.subtle.importKey(
            'raw',
            new TextEncoder().encode(hmacKey),
            { name: 'HMAC', hash: algo },
            false,
            ['sign']
          );
          const sig = await crypto.subtle.sign('HMAC', k, data);
          out[`HMAC-${algo}`] = toHex(sig);
        } else {
          const buf = await crypto.subtle.digest(algo, data);
          out[algo] = toHex(buf);
        }
      }
      if (active) setDigests(out);
    };
    void run();
    return () => {
      active = false;
    };
  }, [text, hmacKey]);

  return (
    <div className="space-y-4">
      <textarea
        rows={5}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Text to hash..."
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />
      <input
        type="text"
        value={hmacKey}
        onChange={(e) => setHmacKey(e.target.value)}
        placeholder="Optional HMAC secret key (leave blank for standard digests)"
        className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />
      <div className="space-y-2">
        {Object.entries(digests).map(([label, val]) => (
          <div key={label} className="glass-recessed rounded-lg p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase text-[var(--text-muted)]">
                {label}
              </span>
              <button
                type="button"
                onClick={() => void copy(val, label)}
                className="text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                {copiedKey === label ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="font-mono text-xs break-all text-[var(--text-primary)]">{val}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const FileHashTool: React.FC<{ onRecordFile?: (file: File) => void }> = ({ onRecordFile }) => {
  const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [expected, setExpected] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const handleFile = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    onRecordFile?.(file);
    setFileInfo({ name: file.name, size: file.size });
    const buf = await file.arrayBuffer();
    const algos = ['SHA-256', 'SHA-384', 'SHA-512', 'SHA-1'] as const;
    const entries = await Promise.all(
      algos.map(async (a) => [a, toHex(await crypto.subtle.digest(a, buf))] as const)
    );
    setHashes(Object.fromEntries(entries));
  };

  const matched = expected.trim()
    ? Object.entries(hashes).find(([, v]) => v.toLowerCase() === expected.trim().toLowerCase())?.[0]
    : undefined;

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Drop any file to compute local checksums"
        hint="SHA-256, SHA-384, SHA-512 & SHA-1 computed in memory"
        onFiles={(f) => void handleFile(f)}
      />

      {fileInfo && (
        <div className="space-y-3">
          <div className="font-mono text-xs text-[var(--text-secondary)]">
            {fileInfo.name} ({fileInfo.size.toLocaleString()} bytes)
          </div>
          <input
            type="text"
            value={expected}
            onChange={(e) => setExpected(e.target.value)}
            placeholder="Paste expected checksum to verify..."
            className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
          {expected.trim() && (
            <div
              className={`rounded-md px-3 py-2 font-mono text-xs ${
                matched
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
              }`}
            >
              {matched ? `Verified match (${matched})` : 'No hash matches the expected checksum'}
            </div>
          )}
          <div className="space-y-2">
            {Object.entries(hashes).map(([algo, val]) => (
              <div key={algo} className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)]">{algo}</span>
                  <button
                    type="button"
                    onClick={() => void copy(val, algo)}
                    className="text-xs font-semibold text-[var(--accent)]"
                  >
                    {copiedKey === algo ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <div className="font-mono text-xs break-all text-[var(--text-primary)]">{val}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. ID, RANDOM STRING & SECRET GENERATORS ---------------- */
function uuidv7(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const ts = BigInt(Date.now());
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = toHex(bytes);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const IdGeneratorTool: React.FC<{ mode: 'uuid' | 'nanoid' | 'random-string' | 'secret' }> = ({
  mode,
}) => {
  const [count, setCount] = useState(5);
  const [uuidVersion, setUuidVersion] = useState<'v4' | 'v7'>('v4');
  const [length, setLength] = useState(mode === 'nanoid' ? 21 : mode === 'secret' ? 32 : 24);
  const [alphabet, setAlphabet] = useState(
    mode === 'nanoid'
      ? '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz-'
      : 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  );
  const [secretFormat, setSecretFormat] = useState<'hex' | 'base64' | 'base64url'>('hex');
  const [items, setItems] = useState<string[]>([]);
  const { copiedKey, copy } = useCopyFlag();

  const generate = () => {
    const list: string[] = [];
    for (let i = 0; i < count; i++) {
      if (mode === 'uuid') {
        list.push(uuidVersion === 'v7' ? uuidv7() : crypto.randomUUID());
      } else if (mode === 'secret') {
        const bytes = new Uint8Array(length);
        crypto.getRandomValues(bytes);
        if (secretFormat === 'hex') list.push(toHex(bytes));
        else if (secretFormat === 'base64url') list.push(toBase64Url(bytes));
        else {
          let bin = '';
          bytes.forEach((b) => (bin += String.fromCharCode(b)));
          list.push(btoa(bin));
        }
      } else {
        const chars = alphabet || 'abcdefghijklmnopqrstuvwxyz0123456789';
        const buf = new Uint32Array(length);
        crypto.getRandomValues(buf);
        let s = '';
        for (let j = 0; j < length; j++) s += chars[buf[j] % chars.length];
        list.push(s);
      }
    }
    setItems(list);
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, count, uuidVersion, length, alphabet, secretFormat]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2.5">
        {mode === 'uuid' && (
          <div className="flex gap-1.5">
            {(['v4', 'v7'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setUuidVersion(v)}
                className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold ${
                  uuidVersion === v ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                UUID {v}
              </button>
            ))}
          </div>
        )}
        {mode === 'secret' && (
          <select
            value={secretFormat}
            onChange={(e) => setSecretFormat(e.target.value as typeof secretFormat)}
            className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent"
          >
            <option value="hex" className="bg-white dark:bg-slate-900">Hex</option>
            <option value="base64" className="bg-white dark:bg-slate-900">Base64</option>
            <option value="base64url" className="bg-white dark:bg-slate-900">Base64URL</option>
          </select>
        )}
        {mode !== 'uuid' && (
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>{mode === 'secret' ? 'Bytes' : 'Length'}</span>
            <input
              type="number"
              min={4}
              max={128}
              value={length}
              onChange={(e) => setLength(Math.max(4, Math.min(128, Number(e.target.value))))}
              className="glass-recessed w-16 rounded-md px-2 py-1.5 font-mono text-xs text-center"
            />
          </label>
        )}
        <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <span>Count</span>
          <input
            type="number"
            min={1}
            max={50}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value))))}
            className="glass-recessed w-16 rounded-md px-2 py-1.5 font-mono text-xs text-center"
          />
        </label>
        <button
          type="button"
          onClick={generate}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Regenerate
        </button>
        <button
          type="button"
          onClick={() => void copy(items.join('\n'), 'all')}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold"
        >
          {copiedKey === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy All
        </button>
      </div>

      {(mode === 'nanoid' || mode === 'random-string') && (
        <input
          type="text"
          value={alphabet}
          onChange={(e) => setAlphabet(e.target.value)}
          placeholder="Custom alphabet"
          className="glass-recessed w-full rounded-lg px-3.5 py-2 font-mono text-xs text-[var(--text-primary)]"
        />
      )}

      <div className="space-y-1.5">
        {items.map((item, i) => (
          <div key={i} className="glass-recessed rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="font-mono text-xs break-all text-[var(--text-primary)]">{item}</span>
            <button
              type="button"
              onClick={() => void copy(item, String(i))}
              className="shrink-0 text-xs font-semibold text-[var(--accent)]"
            >
              {copiedKey === String(i) ? 'Copied' : 'Copy'}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 7. TOTP 2FA GENERATOR ---------------- */
function decodeBase32(input: string): Uint8Array {
  const clean = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export const TotpGeneratorTool: React.FC = () => {
  const [input, setInput] = useState('JBSWY3DPEHPK3PXP');
  const [issuer, setIssuer] = useState('Jellykit');
  const [account, setAccount] = useState('dev@jellykit.site');
  const [digits, setDigits] = useState(6);
  const [period, setPeriod] = useState(30);
  const [code, setCode] = useState('------');
  const [remaining, setRemaining] = useState(30);
  const [qrUrl, setQrUrl] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const parsedSecret = useMemo(() => {
    const trimmed = input.trim();
    if (trimmed.startsWith('otpauth://')) {
      try {
        const u = new URL(trimmed);
        return u.searchParams.get('secret') ?? '';
      } catch {
        return '';
      }
    }
    return trimmed;
  }, [input]);

  const otpauthUri = useMemo(
    () =>
      `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${encodeURIComponent(
        parsedSecret.toUpperCase().replace(/[^A-Z2-7]/g, '')
      )}&issuer=${encodeURIComponent(issuer)}&digits=${digits}&period=${period}`,
    [issuer, account, parsedSecret, digits, period]
  );

  useEffect(() => {
    void QRCode.toDataURL(otpauthUri, { width: 160, margin: 1 }).then(setQrUrl).catch(() => setQrUrl(''));
  }, [otpauthUri]);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      const nowSec = Math.floor(Date.now() / 1000);
      const rem = period - (nowSec % period);
      if (active) setRemaining(rem);
      const keyBytes = decodeBase32(parsedSecret);
      if (keyBytes.length === 0) {
        if (active) setCode('------');
        return;
      }
      const counter = Math.floor(nowSec / period);
      const msg = new Uint8Array(8);
      let tmp = counter;
      for (let i = 7; i >= 0; i--) {
        msg[i] = tmp & 0xff;
        tmp = Math.floor(tmp / 256);
      }
      try {
        const key = await crypto.subtle.importKey('raw', keyBytes, { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
        const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', key, msg));
        const offset = hmac[hmac.length - 1] & 0x0f;
        const bin =
          ((hmac[offset] & 0x7f) << 24) |
          ((hmac[offset + 1] & 0xff) << 16) |
          ((hmac[offset + 2] & 0xff) << 8) |
          (hmac[offset + 3] & 0xff);
        const otp = String(bin % 10 ** digits).padStart(digits, '0');
        if (active) setCode(otp);
      } catch {
        if (active) setCode('------');
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [parsedSecret, digits, period]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-8 space-y-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Base32 secret or otpauth://totp/... URI"
            className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)]"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <input
              type="text"
              value={issuer}
              onChange={(e) => setIssuer(e.target.value)}
              placeholder="Issuer"
              className="glass-recessed rounded-md px-3 py-2 text-xs"
            />
            <input
              type="text"
              value={account}
              onChange={(e) => setAccount(e.target.value)}
              placeholder="Account"
              className="glass-recessed rounded-md px-3 py-2 text-xs"
            />
            <select
              value={digits}
              onChange={(e) => setDigits(Number(e.target.value))}
              className="glass-pill rounded-md px-3 py-2 text-xs bg-transparent"
            >
              <option value={6} className="bg-white dark:bg-slate-900">6 digits</option>
              <option value={8} className="bg-white dark:bg-slate-900">8 digits</option>
            </select>
            <input
              type="number"
              min={10}
              max={120}
              value={period}
              onChange={(e) => setPeriod(Math.max(10, Number(e.target.value)))}
              className="glass-recessed rounded-md px-3 py-2 font-mono text-xs text-center"
            />
          </div>
          <div className="glass-recessed rounded-lg p-4 flex items-center justify-between">
            <div>
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                Current Code ({remaining}s left)
              </div>
              <div className="font-mono text-3xl font-bold tracking-[0.2em] text-[var(--text-primary)]">
                {code}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void copy(code, 'totp')}
              className="hw-primary rounded-md px-3.5 py-2 text-xs font-semibold"
            >
              {copiedKey === 'totp' ? 'Copied' : 'Copy Code'}
            </button>
          </div>
        </div>
        {qrUrl && (
          <div className="md:col-span-4 glass-recessed rounded-lg p-4 flex flex-col items-center gap-2">
            <img src={qrUrl} alt="TOTP Setup QR" className="rounded bg-white p-1.5" />
            <span className="font-mono text-[10px] text-[var(--text-muted)]">Scan with Authenticator</span>
          </div>
        )}
      </div>
    </div>
  );
};

/* ---------------- 8. KEY PAIR / SSH / RSA GENERATORS ---------------- */
export const CryptoKeyGenTool: React.FC<{ mode: 'key-pair' | 'ssh-key' | 'rsa-key' }> = ({ mode }) => {
  const [algo, setAlgo] = useState<'Ed25519' | 'ECDSA' | 'RSA'>(
    mode === 'rsa-key' ? 'RSA' : 'Ed25519'
  );
  const [rsaBits, setRsaBits] = useState<2048 | 3072 | 4096>(2048);
  const [comment, setComment] = useState('dev@jellykit.site');
  const [pubOut, setPubOut] = useState('');
  const [privOut, setPrivOut] = useState('');
  const [jwkOut, setJwkOut] = useState('');
  const [err, setErr] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const generateKeys = async () => {
    setErr('');
    try {
      let kp: CryptoKeyPair;
      if (algo === 'Ed25519') {
        try {
          kp = (await crypto.subtle.generateKey({ name: 'Ed25519' } as AlgorithmIdentifier, true, [
            'sign',
            'verify',
          ])) as CryptoKeyPair;
        } catch {
          kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
            'sign',
            'verify',
          ]);
        }
      } else if (algo === 'ECDSA') {
        kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, [
          'sign',
          'verify',
        ]);
      } else {
        kp = await crypto.subtle.generateKey(
          {
            name: 'RSASSA-PKCS1-v1_5',
            modulusLength: rsaBits,
            publicExponent: new Uint8Array([1, 0, 1]),
            hash: 'SHA-256',
          },
          true,
          ['sign', 'verify']
        );
      }

      const [spki, pkcs8, jwkPub] = await Promise.all([
        crypto.subtle.exportKey('spki', kp.publicKey),
        crypto.subtle.exportKey('pkcs8', kp.privateKey),
        crypto.subtle.exportKey('jwk', kp.publicKey),
      ]);

      const pubPem = arrayBufferToPem(spki, 'PUBLIC KEY');
      const privPem = arrayBufferToPem(pkcs8, 'PRIVATE KEY');

      if (mode === 'ssh-key' && algo === 'Ed25519' && jwkPub.x) {
        const rawPub = fromBase64Url(jwkPub.x);
        const typeStr = new TextEncoder().encode('ssh-ed25519');
        const buf = new Uint8Array(4 + typeStr.length + 4 + rawPub.length);
        const view = new DataView(buf.buffer);
        view.setUint32(0, typeStr.length);
        buf.set(typeStr, 4);
        view.setUint32(4 + typeStr.length, rawPub.length);
        buf.set(rawPub, 8 + typeStr.length);
        let bin = '';
        buf.forEach((b) => (bin += String.fromCharCode(b)));
        setPubOut(`ssh-ed25519 ${btoa(bin)} ${comment}`);
      } else {
        setPubOut(pubPem);
      }
      setPrivOut(privPem);
      setJwkOut(JSON.stringify(jwkPub, null, 2));
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Key generation failed');
    }
  };

  useEffect(() => {
    void generateKeys();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {mode !== 'rsa-key' && (
          <select
            value={algo}
            onChange={(e) => setAlgo(e.target.value as typeof algo)}
            className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent"
          >
            <option value="Ed25519" className="bg-white dark:bg-slate-900">Ed25519</option>
            {mode === 'key-pair' && <option value="ECDSA" className="bg-white dark:bg-slate-900">ECDSA P-256</option>}
            <option value="RSA" className="bg-white dark:bg-slate-900">RSA</option>
          </select>
        )}
        {algo === 'RSA' && (
          <select
            value={rsaBits}
            onChange={(e) => setRsaBits(Number(e.target.value) as typeof rsaBits)}
            className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent"
          >
            <option value={2048} className="bg-white dark:bg-slate-900">2048-bit</option>
            <option value={3072} className="bg-white dark:bg-slate-900">3072-bit</option>
            <option value={4096} className="bg-white dark:bg-slate-900">4096-bit</option>
          </select>
        )}
        {mode === 'ssh-key' && (
          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Comment (e.g. email)"
            className="glass-recessed flex-1 min-w-[180px] rounded-md px-3 py-2 font-mono text-xs"
          />
        )}
        <button type="button" onClick={() => void generateKeys()} className="hw-primary rounded-md px-4 py-2 text-xs font-semibold">
          Generate Key Pair
        </button>
      </div>

      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="glass-recessed rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Public Key</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => void copy(pubOut, 'pub')} className="text-xs font-semibold text-[var(--accent)]">
                {copiedKey === 'pub' ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([pubOut], { type: 'text/plain' }), 'id_key.pub')}
                className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1"
              >
                <Download className="h-3 w-3" />
              </button>
            </div>
          </div>
          <pre className="font-mono text-[11px] whitespace-pre-wrap break-all text-[var(--text-primary)]">{pubOut}</pre>
        </div>

        <div className="glass-recessed rounded-lg p-3.5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Private Key (PKCS#8 PEM)</span>
            <div className="flex gap-2">
              <button type="button" onClick={() => void copy(privOut, 'priv')} className="text-xs font-semibold text-[var(--accent)]">
                {copiedKey === 'priv' ? 'Copied' : 'Copy'}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([privOut], { type: 'text/plain' }), 'id_key.pem')}
                className="text-xs text-[var(--text-secondary)] inline-flex items-center gap-1"
              >
                <Download className="h-3 w-3" />
              </button>
            </div>
          </div>
          <pre className="font-mono text-[11px] whitespace-pre-wrap break-all max-h-56 overflow-y-auto text-[var(--text-primary)]">
            {privOut}
          </pre>
        </div>
      </div>

      {jwkOut && (
        <details className="glass-recessed rounded-lg p-3.5">
          <summary className="cursor-pointer font-mono text-[11px] font-semibold uppercase text-[var(--text-muted)]">
            Public JWK
          </summary>
          <pre className="mt-2 font-mono text-[11px] text-[var(--text-primary)] overflow-x-auto">{jwkOut}</pre>
        </details>
      )}
    </div>
  );
};
