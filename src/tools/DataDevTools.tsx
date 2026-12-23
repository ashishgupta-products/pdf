import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Download, Clock } from 'lucide-react';
import { downloadBlob } from './toolUtils';
import { pluralize } from '../utils/format';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- JSON FORMATTER ---------------- */
export const JsonFormatterTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [input, setInput] = useState(
    '{\n  "app": "Jellykit",\n  "privacy": "100% local",\n  "uploads": 0,\n  "categories": ["Images", "PDF", "Data", "Developer"]\n}'
  );
  const [indent, setIndent] = useState(2);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialPayload?.text) {
      setInput(initialPayload.text);
    } else if (initialPayload?.file) {
      onRecordFile(initialPayload.file);
      void initialPayload.file.text().then(setInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.text]);

  const parsed = useMemo(() => {
    try {
      const value = JSON.parse(input) as unknown;
      return { ok: true as const, value, error: null };
    } catch (e) {
      return {
        ok: false as const,
        value: null,
        error: e instanceof Error ? e.message : 'Invalid JSON',
      };
    }
  }, [input]);

  const format = (spaces: number) => {
    if (!parsed.ok) return;
    setInput(JSON.stringify(parsed.value, null, spaces));
  };

  const copyOut = async () => {
    await navigator.clipboard.writeText(input);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => format(indent)}
            disabled={!parsed.ok}
            className="hw-primary rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Pretty Format
          </button>
          <button
            type="button"
            onClick={() => format(0)}
            disabled={!parsed.ok}
            className="glass-pill rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-40"
          >
            Minify
          </button>
          <select
            id="json-indent"
            name="json-indent"
            value={indent}
            onChange={(e) => setIndent(Number(e.target.value))}
            className="glass-pill rounded-full px-3 py-2 text-xs font-semibold bg-transparent focus:outline-none"
          >
            <option value={2} className="bg-white dark:bg-slate-900">2 spaces</option>
            <option value={4} className="bg-white dark:bg-slate-900">4 spaces</option>
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              parsed.ok
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
            }`}
          >
            {parsed.ok ? 'Valid JSON' : 'Syntax Error'}
          </span>
          <button
            type="button"
            onClick={() => void copyOut()}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {!parsed.ok && (
        <div className="rounded-2xl bg-rose-500/12 border border-rose-500/25 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-300 font-mono">
          {parsed.error}
        </div>
      )}

      <textarea
        id="json-editor-input"
        name="json-editor-input"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        spellCheck={false}
        rows={14}
        className="glass-recessed w-full rounded-lg p-4 font-mono text-xs leading-relaxed text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
      />
    </div>
  );
};

/* ---------------- CSV STUDIO ---------------- */
function parseCsvRows(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell);
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell);
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export const CsvStudioTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [csvText, setCsvText] = useState(
    'Name,Category,Processing,Status\nPhoto Editor,Images,Canvas,Live\nMerge PDF,PDF,pdf-lib,Live\nJSON Formatter,Developer,Native JS,Live\nPassword Generator,Security,Web Crypto,Live'
  );
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (initialPayload?.text) {
      setCsvText(initialPayload.text);
    } else if (initialPayload?.file) {
      onRecordFile(initialPayload.file);
      void initialPayload.file.text().then(setCsvText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.text]);

  const rows = useMemo(() => parseCsvRows(csvText), [csvText]);
  const headers = rows[0] ?? [];
  const bodyRows = rows.slice(1).filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return r.some((cell) => cell.toLowerCase().includes(q));
  });

  const exportJson = () => {
    const objects = bodyRows.map((r) =>
      Object.fromEntries(headers.map((h, i) => [h || `col_${i + 1}`, r[i] ?? '']))
    );
    downloadBlob(
      new Blob([JSON.stringify(objects, null, 2)], { type: 'application/json' }),
      'table-export.json'
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter rows..."
            className="glass-pill rounded-full px-4 py-2 text-xs bg-transparent focus:outline-none"
          />
          <span className="text-xs text-[var(--text-muted)]">
            {bodyRows.length} rows · {headers.length} columns
          </span>
        </div>
        <div className="flex items-center gap-2">
          <label className="glass-pill cursor-pointer rounded-full px-3.5 py-2 text-xs font-semibold">
            Load CSV
            <input
              type="file"
              accept=".csv,.tsv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onRecordFile(f);
                  void f.text().then(setCsvText);
                }
              }}
            />
          </label>
          <button
            type="button"
            onClick={exportJson}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
        </div>
      </div>

      <div className="glass-recessed rounded-lg overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-black/8 dark:border-white/10">
              {headers.map((h, i) => (
                <th key={i} className="px-4 py-3 font-bold text-[var(--text-primary)]">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {bodyRows.map((r, ri) => (
              <tr
                key={ri}
                className="border-b border-black/4 dark:border-white/5 last:border-none hover:bg-white/40 dark:hover:bg-white/5"
              >
                {headers.map((_, ci) => (
                  <td key={ci} className="px-4 py-2.5 text-[var(--text-secondary)]">
                    {r[ci] ?? ''}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <textarea
        value={csvText}
        onChange={(e) => setCsvText(e.target.value)}
        rows={6}
        spellCheck={false}
        className="glass-recessed w-full rounded-3xl p-4 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />
    </div>
  );
};

/* ---------------- REGEX TESTER ---------------- */
export const RegexTesterTool: React.FC = () => {
  const [pattern, setPattern] = useState('([A-Za-z0-9._%+-]+)@([A-Za-z0-9.-]+\\.[A-Za-z]{2,})');
  const [flags, setFlags] = useState('g');
  const [sample, setSample] = useState(
    'Contact support@simpletoolss.vercel.app or ashish@example.com for details.'
  );
  const [replaceWith, setReplaceWith] = useState('$1 [at] $2');
  const [showReplace, setShowReplace] = useState(true);

  const result = useMemo(() => {
    try {
      const re = new RegExp(pattern, flags);
      const matches: { text: string; index: number; groups: string[] }[] = [];
      if (flags.includes('g')) {
        let m: RegExpExecArray | null;
        while ((m = re.exec(sample)) !== null) {
          matches.push({ text: m[0], index: m.index, groups: m.slice(1) });
          if (m[0] === '') re.lastIndex++;
          if (matches.length > 200) break;
        }
      } else {
        const m = re.exec(sample);
        if (m) matches.push({ text: m[0], index: m.index, groups: m.slice(1) });
      }
      const replaced = showReplace ? sample.replace(new RegExp(pattern, flags), replaceWith) : '';
      return { ok: true as const, matches, replaced, error: null };
    } catch (e) {
      return {
        ok: false as const,
        matches: [],
        replaced: '',
        error: e instanceof Error ? e.message : 'Invalid pattern',
      };
    }
  }, [pattern, flags, sample, replaceWith, showReplace]);

  const toggleFlag = (f: string) => {
    setFlags((prev) => (prev.includes(f) ? prev.replace(f, '') : prev + f));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="glass-recessed flex-1 min-w-[240px] flex items-center rounded-lg px-4 py-2.5">
          <span className="font-mono text-xs text-[var(--text-muted)] mr-1">/</span>
          <input
            type="text"
            value={pattern}
            onChange={(e) => setPattern(e.target.value)}
            className="w-full bg-transparent font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
          <span className="font-mono text-xs text-[var(--text-muted)] ml-1">/</span>
        </div>
        <div className="flex items-center gap-1">
          {['g', 'i', 'm', 's'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => toggleFlag(f)}
              className={`rounded-md px-2.5 py-2 font-mono text-xs font-semibold ${
                flags.includes(f) ? 'hw-primary' : 'glass-pill text-[var(--text-muted)]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setShowReplace((v) => !v)}
          className={`rounded-md px-3 py-2 font-mono text-xs font-semibold ${
            showReplace ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
          }`}
        >
          Replace
        </button>
        <span className="rounded-full bg-blue-500/15 px-3 py-1.5 text-xs font-semibold text-blue-600 dark:text-blue-300">
          {result.ok ? pluralize(result.matches.length, 'match', 'matches') : 'Invalid RegExp'}
        </span>
      </div>

      {!result.ok && (
        <div className="text-xs text-rose-500 font-mono">{result.error}</div>
      )}

      <textarea
        value={sample}
        onChange={(e) => setSample(e.target.value)}
        rows={6}
        className="glass-recessed w-full rounded-lg p-4 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />

      {showReplace && (
        <div className="space-y-2">
          <input
            type="text"
            value={replaceWith}
            onChange={(e) => setReplaceWith(e.target.value)}
            placeholder="Replacement string (supports $1, $2, $&)"
            className="glass-recessed w-full rounded-lg px-4 py-2.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
          />
          {result.ok && (
            <pre className="glass-recessed w-full rounded-lg p-4 font-mono text-xs text-[var(--text-primary)] whitespace-pre-wrap break-all">
              {result.replaced}
            </pre>
          )}
        </div>
      )}

      {result.matches.length > 0 && (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
            Matches &amp; Capture Groups
          </div>
          <div className="flex flex-wrap gap-2">
            {result.matches.map((m, i) => (
              <div
                key={i}
                className="rounded-md bg-amber-300/35 dark:bg-amber-400/15 border border-amber-400/30 px-2.5 py-1.5 font-mono text-xs text-[var(--text-primary)]"
              >
                <div>
                  {m.text} <span className="text-[10px] opacity-60">@{m.index}</span>
                </div>
                {m.groups.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1 text-[10px] text-[var(--text-secondary)]">
                    {m.groups.map((g, gi) => (
                      <span key={gi} className="rounded bg-[var(--surface-plate)] px-1.5 py-0.5">
                        ${gi + 1}: {g ?? 'undefined'}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- TIMESTAMP CONVERTER ---------------- */
function wallClockInTzToUnix(localStr: string, tz: string): number | null {
  const m = localStr.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) return null;
  const [, ys, ms, ds, hs, mins, ss] = m;
  const y = Number(ys);
  const mo = Number(ms);
  const d = Number(ds);
  const h = Number(hs);
  const mi = Number(mins);
  const s = Number(ss ?? 0);
  if (tz === 'UTC') return Math.floor(Date.UTC(y, mo - 1, d, h, mi, s) / 1000);
  try {
    const targetUtc = Date.UTC(y, mo - 1, d, h, mi, s);
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
    const toZonedUtc = (utcMs: number) => {
      const parts = fmt.formatToParts(new Date(utcMs));
      const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
      const hr = get('hour') % 24;
      return Date.UTC(get('year'), get('month') - 1, get('day'), hr, get('minute'), get('second'));
    };
    let guess = targetUtc;
    for (let i = 0; i < 2; i++) {
      const diff = toZonedUtc(guess) - targetUtc;
      guess -= diff;
    }
    return Math.floor(guess / 1000);
  } catch {
    return Math.floor(new Date(localStr).getTime() / 1000);
  }
}

export const TimestampConverterTool: React.FC<{ initialPayload?: DroppedPayload }> = ({
  initialPayload,
}) => {
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  const [epochInput, setEpochInput] = useState(() => String(Math.floor(Date.now() / 1000)));
  const [tz, setTz] = useState('UTC');

  useEffect(() => {
    if (initialPayload?.text && /^\d{10,13}$/.test(initialPayload.text.trim())) {
      setEpochInput(initialPayload.text.trim());
    }
  }, [initialPayload?.text]);

  useEffect(() => {
    const id = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 1000);
    return () => clearInterval(id);
  }, []);

  const num = Number(epochInput.trim());
  const ms = epochInput.trim().length >= 13 ? num : num * 1000;
  const dateObj = !Number.isNaN(ms) && epochInput.trim() !== '' ? new Date(ms) : null;
  const valid = dateObj !== null && !Number.isNaN(dateObj.getTime());

  const tzFormatted = useMemo(() => {
    if (!valid || !dateObj) return '';
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: tz,
        dateStyle: 'full',
        timeStyle: 'long',
      }).format(dateObj);
    } catch {
      return dateObj.toUTCString();
    }
  }, [valid, dateObj, tz]);

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            Current Unix Epoch (seconds)
          </div>
          <div className="text-2xl font-bold tabular-nums font-mono text-[var(--text-primary)]">
            {now}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={tz}
            onChange={(e) => setTz(e.target.value)}
            className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent focus:outline-none"
          >
            {['UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo'].map((z) => (
              <option key={z} value={z} className="bg-white dark:bg-slate-900">{z}</option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setEpochInput(String(now))}
            className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
          >
            <Clock className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            Use current time
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Unix timestamp (seconds or ms)
          </span>
          <input
            type="text"
            value={epochInput}
            onChange={(e) => setEpochInput(e.target.value)}
            className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:outline-none"
          />
        </label>
        <label className="block space-y-1.5">
          <span className="text-xs font-semibold text-[var(--text-secondary)]">
            Pick Date / Time ({tz}) → Epoch
          </span>
          <input
            type="datetime-local"
            onChange={(e) => {
              if (e.target.value) {
                const sec = wallClockInTzToUnix(e.target.value, tz);
                if (sec !== null) setEpochInput(String(sec));
              }
            }}
            className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:outline-none"
          />
        </label>
      </div>

      {valid && dateObj ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'ISO 8601 (UTC)', value: dateObj.toISOString() },
            { label: `Selected Zone (${tz})`, value: tzFormatted },
            { label: 'Local Date & Time', value: dateObj.toLocaleString() },
            { label: 'Milliseconds', value: String(dateObj.getTime()) },
          ].map((row) => (
            <div key={row.label} className="glass-recessed rounded-lg p-3.5">
              <div className="text-[11px] text-[var(--text-muted)]">{row.label}</div>
              <div className="mt-0.5 font-mono text-xs font-semibold text-[var(--text-primary)] break-all">
                {row.value}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-rose-500">Enter a valid numeric Unix timestamp.</p>
      )}
    </div>
  );
};

/* ---------------- BASE64 & HASH STUDIO ---------------- */
export const Base64HashTool: React.FC = () => {
  const [text, setText] = useState('Jellykit Liquid Glass — zero uploads.');
  const [hashes, setHashes] = useState<{ sha256: string; sha512: string }>({
    sha256: '',
    sha512: '',
  });

  useEffect(() => {
    let active = true;
    const compute = async () => {
      const data = new TextEncoder().encode(text);
      const [b256, b512] = await Promise.all([
        crypto.subtle.digest('SHA-256', data),
        crypto.subtle.digest('SHA-512', data),
      ]);
      const hex = (buf: ArrayBuffer) =>
        Array.from(new Uint8Array(buf))
          .map((b) => b.toString(16).padStart(2, '0'))
          .join('');
      if (active) {
        setHashes({ sha256: hex(b256), sha512: hex(b512) });
      }
    };
    void compute();
    return () => {
      active = false;
    };
  }, [text]);

  const base64Encoded = useMemo(() => {
    try {
      const bytes = new TextEncoder().encode(text);
      let bin = '';
      bytes.forEach((b) => (bin += String.fromCharCode(b)));
      return btoa(bin);
    } catch {
      return '';
    }
  }, [text]);

  return (
    <div className="space-y-4">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={5}
        placeholder="Type or paste text to encode & hash..."
        className="glass-recessed w-full rounded-3xl p-4 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />

      <div className="space-y-2.5">
        {[
          { label: 'Base64 (UTF-8)', value: base64Encoded },
          { label: 'URL Encoded', value: encodeURIComponent(text) },
          { label: 'SHA-256', value: hashes.sha256 },
          { label: 'SHA-512', value: hashes.sha512 },
        ].map((item) => (
          <div key={item.label} className="glass-recessed rounded-2xl p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                {item.label}
              </span>
              <button
                type="button"
                onClick={() => void navigator.clipboard.writeText(item.value)}
                className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline"
              >
                Copy
              </button>
            </div>
            <div className="font-mono text-xs text-[var(--text-primary)] break-all">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
