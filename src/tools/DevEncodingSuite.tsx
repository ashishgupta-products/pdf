import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Download, ArrowLeftRight } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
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

/* ---------------- 1. BASE64 ENCODER & DECODER ---------------- */
export const Base64EncoderTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile?: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [text, setText] = useState('Jellykit runs locally — zero uploads.');
  const [dataUrl, setDataUrl] = useState('');
  const [mime, setMime] = useState('text/plain');
  const [fileName, setFileName] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const encodeFile = (file: File) => {
    onRecordFile?.(file);
    setFileName(file.name);
    setMime(file.type || 'application/octet-stream');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setDataUrl(reader.result);
    };
    reader.readAsDataURL(file);
  };

  useEffect(() => {
    if (initialPayload?.text) setText(initialPayload.text);
    else if (initialPayload?.file) encodeFile(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload]);

  const textBase64 = useMemo(() => {
    const bytes = new TextEncoder().encode(text);
    let bin = '';
    bytes.forEach((b) => (bin += String.fromCharCode(b)));
    return btoa(bin);
  }, [text]);

  const activeB64 = dataUrl ? dataUrl.split(',')[1] ?? '' : textBase64;
  const activeDataUrl = dataUrl || `data:${mime};base64,${textBase64}`;

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Optional: drop any file to Base64-encode"
        hint="Or type/paste UTF-8 text below"
        onFiles={(f) => {
          if (f[0]) encodeFile(f[0]);
        }}
      />

      {fileName ? (
        <div className="flex items-center justify-between glass-recessed rounded-lg px-3.5 py-2 text-xs">
          <span className="font-mono text-[var(--text-primary)]">
            File: {fileName} ({mime})
          </span>
          <button
            type="button"
            onClick={() => {
              setDataUrl('');
              setFileName('');
              setMime('text/plain');
            }}
            className="text-xs font-semibold text-[var(--accent)]"
          >
            Switch to text
          </button>
        </div>
      ) : (
        <textarea
          rows={5}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
      )}

      {[
        { label: 'Raw Base64', val: activeB64, key: 'raw' },
        { label: 'Data URL', val: activeDataUrl, key: 'data' },
      ].map((row) => (
        <div key={row.key} className="glass-recessed rounded-lg p-3.5 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{row.label}</span>
            <button
              type="button"
              onClick={() => void copy(row.val, row.key)}
              className="text-xs font-semibold text-[var(--accent)]"
            >
              {copiedKey === row.key ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="font-mono text-xs break-all max-h-40 overflow-y-auto text-[var(--text-primary)]">
            {row.val}
          </div>
        </div>
      ))}
    </div>
  );
};

export const Base64DecoderTool: React.FC = () => {
  const [input, setInput] = useState('SmVsbHlraXQgcnVucyBsb2NhbGx5IOKAlCB6ZXJvIHVwbG9hZHMu');
  const { copiedKey, copy } = useCopyFlag();

  const decoded = useMemo(() => {
    try {
      const cleaned = input.trim().replace(/^data:([^;]+);base64,/, '');
      const mimeMatch = input.trim().match(/^data:([^;]+);base64,/);
      const bin = atob(cleaned.replace(/\s+/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
      return { ok: true as const, text, bytes, mime: mimeMatch?.[1] ?? 'application/octet-stream' };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid Base64 string' };
    }
  }, [input]);

  return (
    <div className="space-y-4">
      <textarea
        rows={5}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Paste Base64 string or data:...;base64,... URL"
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />
      {!decoded.ok ? (
        <div className="text-xs font-mono text-rose-500">{decoded.error}</div>
      ) : (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Decoded UTF-8 ({decoded.bytes.length} bytes)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => void copy(decoded.text, 'dec')}
                className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
              >
                {copiedKey === 'dec' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                {copiedKey === 'dec' ? 'Copied' : 'Copy Text'}
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(new Blob([decoded.bytes], { type: decoded.mime }), 'decoded.bin')}
                className="hw-primary inline-flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold"
              >
                <Download className="h-3 w-3" />
                Download File
              </button>
            </div>
          </div>
          <pre className="font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
            {decoded.text}
          </pre>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. TEXT ENCODERS & DECODERS ---------------- */
export type TextEncodingMode =
  | 'base32'
  | 'url-encode'
  | 'url-decode'
  | 'html-encode'
  | 'html-decode'
  | 'hex-encode'
  | 'hex-decode'
  | 'binary'
  | 'ascii'
  | 'octal'
  | 'unicode-escape'
  | 'code-point'
  | 'rot13'
  | 'morse';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....', I: '..',
  J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-', Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....',
  7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Encode(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let bits = 0;
  let value = 0;
  let out = '';
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  while (out.length % 8 !== 0) out += '=';
  return out;
}

function base32Decode(str: string): string {
  const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = BASE32_ALPHABET.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new TextDecoder().decode(new Uint8Array(out));
}

export const TextEncodingTool: React.FC<{ mode: TextEncodingMode }> = ({ mode }) => {
  const decodeModes: TextEncodingMode[] = ['url-decode', 'html-decode', 'hex-decode'];
  const [dir, setDir] = useState<'encode' | 'decode'>(decodeModes.includes(mode) ? 'decode' : 'encode');
  const [input, setInput] = useState(() => {
    if (mode === 'url-decode') return 'https%3A%2F%2Fjellykit.site%2Fdeveloper%2F%3Fq%3Dregex%20tester';
    if (mode === 'html-decode') return '&lt;div class=&quot;pill&quot;&gt;Jellykit &amp;amp; Co.&lt;/div&gt;';
    if (mode === 'hex-decode') return '4a 65 6c 6c 79 6b 69 74';
    return 'Jellykit Developer Tools!';
  });
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    setDir(decodeModes.includes(mode) ? 'decode' : 'encode');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const output = useMemo(() => {
    try {
      const enc = new TextEncoder();
      const dec = new TextDecoder();
      switch (mode) {
        case 'base32':
          return dir === 'encode' ? base32Encode(input) : base32Decode(input);
        case 'url-encode':
        case 'url-decode':
          return dir === 'encode' ? encodeURIComponent(input) : decodeURIComponent(input);
        case 'html-encode':
        case 'html-decode': {
          if (dir === 'encode') {
            return input
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;')
              .replace(/"/g, '&quot;')
              .replace(/'/g, '&#39;');
          }
          const ta = document.createElement('textarea');
          ta.innerHTML = input;
          return ta.value;
        }
        case 'hex-encode':
        case 'hex-decode': {
          if (dir === 'encode') {
            return Array.from(enc.encode(input))
              .map((b) => b.toString(16).padStart(2, '0'))
              .join(' ');
          }
          const hex = input.replace(/[^0-9a-fA-F]/g, '');
          const bytes = new Uint8Array(Math.floor(hex.length / 2));
          for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
          return dec.decode(bytes);
        }
        case 'binary': {
          if (dir === 'encode') {
            return Array.from(enc.encode(input))
              .map((b) => b.toString(2).padStart(8, '0'))
              .join(' ');
          }
          const tokens = input.trim().split(/\s+/).filter(Boolean);
          return dec.decode(new Uint8Array(tokens.map((t) => parseInt(t, 2))));
        }
        case 'ascii': {
          if (dir === 'encode') return Array.from(enc.encode(input)).join(' ');
          const nums = input.trim().split(/[\s,]+/).filter(Boolean).map(Number);
          return dec.decode(new Uint8Array(nums));
        }
        case 'octal': {
          if (dir === 'encode') {
            return Array.from(enc.encode(input))
              .map((b) => b.toString(8).padStart(3, '0'))
              .join(' ');
          }
          const tokens = input.trim().split(/\s+/).filter(Boolean);
          return dec.decode(new Uint8Array(tokens.map((t) => parseInt(t, 8))));
        }
        case 'unicode-escape': {
          if (dir === 'encode') {
            return Array.from(input)
              .map((ch) => {
                const cp = ch.codePointAt(0)!;
                return cp <= 0xffff
                  ? `\\u${cp.toString(16).padStart(4, '0')}`
                  : `\\u{${cp.toString(16)}}`;
              })
              .join('');
          }
          return input
            .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
            .replace(/\\u([0-9a-fA-F]{4})/g, (_, h: string) => String.fromCharCode(parseInt(h, 16)));
        }
        case 'code-point': {
          if (dir === 'encode') {
            return Array.from(input)
              .map((ch) => `U+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, '0')}`)
              .join(' ');
          }
          return input
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((tok) => String.fromCodePoint(parseInt(tok.replace(/^U\+/i, ''), 16)))
            .join('');
        }
        case 'rot13':
          return input.replace(/[a-zA-Z]/g, (c) => {
            const base = c <= 'Z' ? 65 : 97;
            return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
          });
        case 'morse': {
          if (dir === 'encode') {
            return input
              .toUpperCase()
              .split(' ')
              .map((word) =>
                word
                  .split('')
                  .map((c) => MORSE_MAP[c] ?? '')
                  .filter(Boolean)
                  .join(' ')
              )
              .join(' / ');
          }
          return input
            .trim()
            .split(/\s*\/\s*/)
            .map((w) =>
              w
                .trim()
                .split(/\s+/)
                .map((code) => MORSE_REV[code] ?? '')
                .join('')
            )
            .join(' ');
        }
      }
    } catch (e) {
      return `Error: ${e instanceof Error ? e.message : 'Conversion failed'}`;
    }
  }, [mode, dir, input]);

  return (
    <div className="space-y-4">
      {mode !== 'rot13' && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDir('encode')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              dir === 'encode' ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            Encode / To
          </button>
          <button
            type="button"
            onClick={() => setDir('decode')}
            className={`rounded-md px-3.5 py-1.5 text-xs font-semibold ${
              dir === 'decode' ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            Decode / From
          </button>
          <button
            type="button"
            onClick={() => {
              setInput(output);
              setDir((d) => (d === 'encode' ? 'decode' : 'encode'));
            }}
            className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            <ArrowLeftRight className="h-3.5 w-3.5" />
            Swap
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={8}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Result</span>
            <button
              type="button"
              onClick={() => void copy(output, 'res')}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
            >
              {copiedKey === 'res' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'res' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="glass-recessed min-h-[178px] w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
            {output}
          </pre>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 3. UNICODE INSPECTOR & WHITESPACE VISUALIZER ---------------- */
export const UnicodeInspectorTool: React.FC = () => {
  const [text, setText] = useState('Hello 👋 café — Ω');
  const enc = useMemo(() => new TextEncoder(), []);

  const chars = useMemo(
    () =>
      Array.from(text).map((ch, idx) => {
        const cp = ch.codePointAt(0)!;
        const utf8 = Array.from(enc.encode(ch))
          .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
          .join(' ');
        const utf16: string[] = [];
        for (let i = 0; i < ch.length; i++) {
          utf16.push(ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0'));
        }
        const kind =
          cp < 32 || cp === 127
            ? 'Control'
            : /\s/.test(ch)
              ? 'Whitespace'
              : cp < 128
                ? 'ASCII'
                : cp > 0xffff
                  ? 'Supplementary / Emoji'
                  : 'Unicode BMP';
        return { idx, ch, cp: `U+${cp.toString(16).toUpperCase().padStart(4, '0')}`, dec: cp, utf8, utf16: utf16.join(' '), kind };
      }),
    [text, enc]
  );

  return (
    <div className="space-y-4">
      <input
        type="text"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-sm text-[var(--text-primary)] focus:outline-none"
      />
      <div className="glass-recessed rounded-lg overflow-x-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="border-b border-[var(--border-plate)] text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-3 py-2">#</th>
              <th className="px-3 py-2">Char</th>
              <th className="px-3 py-2">Code Point</th>
              <th className="px-3 py-2">Dec</th>
              <th className="px-3 py-2">UTF-8</th>
              <th className="px-3 py-2">UTF-16</th>
              <th className="px-3 py-2">Type</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {chars.slice(0, 120).map((c) => (
              <tr key={c.idx}>
                <td className="px-3 py-2 text-[var(--text-muted)]">{c.idx}</td>
                <td className="px-3 py-2 text-sm font-bold">{c.ch === ' ' ? '␣' : c.ch}</td>
                <td className="px-3 py-2 text-[var(--accent)]">{c.cp}</td>
                <td className="px-3 py-2">{c.dec}</td>
                <td className="px-3 py-2">{c.utf8}</td>
                <td className="px-3 py-2">{c.utf16}</td>
                <td className="px-3 py-2 text-[var(--text-secondary)]">{c.kind}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const WhitespaceVisualizerTool: React.FC = () => {
  const [text, setText] = useState('const\ta = "hi\u00A0there";\n  // trailing spaces  \r\nzero\u200Bwidth');

  const stats = useMemo(() => {
    const spaces = (text.match(/ /g) ?? []).length;
    const tabs = (text.match(/\t/g) ?? []).length;
    const nbsp = (text.match(/\u00A0/g) ?? []).length;
    const zw = (text.match(/[\u200B-\u200D\uFEFF]/g) ?? []).length;
    const crlf = (text.match(/\r\n/g) ?? []).length;
    return { spaces, tabs, nbsp, zw, crlf };
  }, [text]);

  const visualized = useMemo(
    () =>
      text
        .replace(/\r\n/g, '␍↵\n')
        .replace(/\n/g, '↵\n')
        .replace(/\t/g, '→   ')
        .replace(/ /g, '·')
        .replace(/\u00A0/g, '⍽')
        .replace(/[\u200B-\u200D\uFEFF]/g, '[ZW]'),
    [text]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2 font-mono text-xs">
        <span className="glass-pill rounded px-2.5 py-1">Spaces (·): {stats.spaces}</span>
        <span className="glass-pill rounded px-2.5 py-1">Tabs (→): {stats.tabs}</span>
        <span className="glass-pill rounded px-2.5 py-1">NBSP (⍽): {stats.nbsp}</span>
        <span className="glass-pill rounded px-2.5 py-1">Zero-width: {stats.zw}</span>
        <span className="glass-pill rounded px-2.5 py-1">CRLF: {stats.crlf}</span>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={8}
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--accent)]">
          {visualized}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 4. HEX VIEWER ---------------- */
export const HexViewerTool: React.FC<{ onRecordFile?: (f: File) => void }> = ({ onRecordFile }) => {
  const [bytes, setBytes] = useState<Uint8Array>(() => new TextEncoder().encode('Jellykit Hex Viewer — inspect raw bytes locally!'));
  const [label, setLabel] = useState('Sample buffer');
  const [searchHex, setSearchHex] = useState('');

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    onRecordFile?.(f);
    setLabel(`${f.name} (${f.size.toLocaleString()} bytes)`);
    const buf = await f.slice(0, 65536).arrayBuffer();
    setBytes(new Uint8Array(buf));
  };

  const rows = useMemo(() => {
    const out: { offset: string; hex: string[]; ascii: string }[] = [];
    for (let i = 0; i < Math.min(bytes.length, 4096); i += 16) {
      const slice = bytes.slice(i, i + 16);
      const hex = Array.from(slice).map((b) => b.toString(16).padStart(2, '0'));
      const ascii = Array.from(slice)
        .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
        .join('');
      out.push({ offset: i.toString(16).padStart(8, '0'), hex, ascii });
    }
    return out;
  }, [bytes]);

  const query = searchHex.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <ToolFileDrop
        label="Drop any file to inspect raw hex bytes"
        hint="Shows first 64 KB in memory (zero uploads)"
        onFiles={(f) => void handleFile(f)}
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-[var(--text-secondary)]">{label}</span>
        <input
          type="text"
          value={searchHex}
          onChange={(e) => setSearchHex(e.target.value)}
          placeholder="Filter hex byte or ASCII..."
          className="glass-recessed rounded-md px-3 py-1.5 font-mono text-xs"
        />
      </div>
      <div className="glass-recessed rounded-lg p-3 overflow-x-auto max-h-96 overflow-y-auto font-mono text-[11px] space-y-1">
        {rows
          .filter((r) => !query || r.hex.join(' ').includes(query) || r.ascii.toLowerCase().includes(query))
          .map((r) => (
            <div key={r.offset} className="flex gap-4 whitespace-pre">
              <span className="text-[var(--text-muted)]">{r.offset}</span>
              <span className="text-[var(--text-primary)] min-w-[360px]">
                {r.hex.map((h) => h).join(' ').padEnd(47, ' ')}
              </span>
              <span className="text-[var(--accent)]">{r.ascii}</span>
            </div>
          ))}
      </div>
    </div>
  );
};

/* ---------------- 5. NUMBER BASE CONVERTER & ASCII TABLE ---------------- */
function parseBigIntBase(str: string, base: number): bigint {
  const clean = str.trim().toLowerCase();
  if (!clean) throw new Error('Empty input');
  const neg = clean.startsWith('-');
  const body = neg ? clean.slice(1) : clean;
  const digits = '0123456789abcdefghijklmnopqrstuvwxyz';
  let acc = 0n;
  const b = BigInt(base);
  for (const ch of body) {
    const val = digits.indexOf(ch);
    if (val < 0 || val >= base) throw new Error(`Invalid digit "${ch}" for base ${base}`);
    acc = acc * b + BigInt(val);
  }
  return neg ? -acc : acc;
}

export const NumberBaseConverterTool: React.FC = () => {
  const [value, setValue] = useState('255');
  const [fromBase, setFromBase] = useState(10);
  const [customTo, setCustomTo] = useState(36);

  const parsed = useMemo(() => {
    try {
      const n = parseBigIntBase(value, fromBase);
      return { ok: true as const, n };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'Invalid number' };
    }
  }, [value, fromBase]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          className="glass-recessed flex-1 min-w-[200px] rounded-lg px-3.5 py-2.5 font-mono text-sm text-[var(--text-primary)]"
        />
        <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <span>From base</span>
          <input
            type="number"
            min={2}
            max={36}
            value={fromBase}
            onChange={(e) => setFromBase(Math.max(2, Math.min(36, Number(e.target.value))))}
            className="glass-recessed w-16 rounded-md px-2 py-2 font-mono text-xs text-center"
          />
        </label>
        <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <span>Custom base</span>
          <input
            type="number"
            min={2}
            max={36}
            value={customTo}
            onChange={(e) => setCustomTo(Math.max(2, Math.min(36, Number(e.target.value))))}
            className="glass-recessed w-16 rounded-md px-2 py-2 font-mono text-xs text-center"
          />
        </label>
      </div>
      {!parsed.ok ? (
        <div className="text-xs font-mono text-rose-500">{parsed.error}</div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[
            { label: 'Binary (Base 2)', val: parsed.n.toString(2) },
            { label: 'Octal (Base 8)', val: parsed.n.toString(8) },
            { label: 'Decimal (Base 10)', val: parsed.n.toString(10) },
            { label: 'Hexadecimal (Base 16)', val: parsed.n.toString(16).toUpperCase() },
            { label: `Base ${customTo}`, val: parsed.n.toString(customTo).toUpperCase() },
          ].map((row) => (
            <div key={row.label} className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{row.label}</div>
              <div className="mt-1 font-mono text-sm font-semibold break-all text-[var(--text-primary)]">
                {row.val}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CTRL_NAMES = [
  'NUL', 'SOH', 'STX', 'ETX', 'EOT', 'ENQ', 'ACK', 'BEL', 'BS', 'TAB', 'LF', 'VT', 'FF', 'CR', 'SO', 'SI',
  'DLE', 'DC1', 'DC2', 'DC3', 'DC4', 'NAK', 'SYN', 'ETB', 'CAN', 'EM', 'SUB', 'ESC', 'FS', 'GS', 'RS', 'US',
];

export const AsciiTableTool: React.FC = () => {
  const [query, setQuery] = useState('');
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Array.from({ length: 128 }, (_, i) => {
      const char = i < 32 ? CTRL_NAMES[i] : i === 32 ? 'SPACE' : i === 127 ? 'DEL' : String.fromCharCode(i);
      return {
        dec: String(i),
        hex: `0x${i.toString(16).toUpperCase().padStart(2, '0')}`,
        oct: i.toString(8).padStart(3, '0'),
        bin: i.toString(2).padStart(8, '0'),
        char,
      };
    }).filter((r) => !q || r.dec === q || r.hex.toLowerCase().includes(q) || r.char.toLowerCase().includes(q));
  }, [query]);

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Filter ASCII by decimal, hex, or character..."
        className="glass-recessed w-full rounded-lg px-3.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
      />
      <div className="glass-recessed rounded-lg max-h-[420px] overflow-auto">
        <table className="w-full text-left font-mono text-xs">
          <thead className="sticky top-0 bg-[var(--surface-plate)] border-b border-[var(--border-plate)] text-[10px] uppercase text-[var(--text-muted)]">
            <tr>
              <th className="px-3 py-2">Dec</th>
              <th className="px-3 py-2">Hex</th>
              <th className="px-3 py-2">Oct</th>
              <th className="px-3 py-2">Binary</th>
              <th className="px-3 py-2">Char</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--hairline)]">
            {rows.map((r) => (
              <tr key={r.dec}>
                <td className="px-3 py-1.5">{r.dec}</td>
                <td className="px-3 py-1.5 text-[var(--accent)]">{r.hex}</td>
                <td className="px-3 py-1.5">{r.oct}</td>
                <td className="px-3 py-1.5 text-[var(--text-secondary)]">{r.bin}</td>
                <td className="px-3 py-1.5 font-bold">{r.char}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

/* ---------------- 6. CASE & SLUG CONVERTERS ---------------- */
export type CaseMode =
  | 'camel'
  | 'pascal'
  | 'snake'
  | 'kebab'
  | 'slug'
  | 'constant'
  | 'dot'
  | 'path'
  | 'lower'
  | 'upper'
  | 'title'
  | 'sentence';

function splitWords(line: string): string[] {
  return line
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

function convertLineCase(line: string, mode: CaseMode): string {
  if (mode === 'lower') return line.toLowerCase();
  if (mode === 'upper') return line.toUpperCase();
  if (mode === 'sentence') {
    const trimmed = line.trim();
    return trimmed ? trimmed[0].toUpperCase() + trimmed.slice(1).toLowerCase() : '';
  }
  if (mode === 'title') {
    return line.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
  }
  if (mode === 'slug') {
    return line
      .normalize('NFKD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }
  const words = splitWords(line);
  if (words.length === 0) return '';
  switch (mode) {
    case 'camel':
      return words
        .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
        .join('');
    case 'pascal':
      return words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('');
    case 'snake':
      return words.map((w) => w.toLowerCase()).join('_');
    case 'kebab':
      return words.map((w) => w.toLowerCase()).join('-');
    case 'constant':
      return words.map((w) => w.toUpperCase()).join('_');
    case 'dot':
      return words.map((w) => w.toLowerCase()).join('.');
    case 'path':
      return words.map((w) => w.toLowerCase()).join('/');
  }
}

export const CaseConverterTool: React.FC<{ mode: CaseMode }> = ({ mode }) => {
  const [activeMode, setActiveMode] = useState<CaseMode>(mode);
  const [input, setInput] = useState('Jellykit Developer Tools\ngetUserProfileById\nhello_world_v2');
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  const output = useMemo(
    () =>
      input
        .split(/\r?\n/)
        .map((l) => convertLineCase(l, activeMode))
        .join('\n'),
    [input, activeMode]
  );

  const modes: { id: CaseMode; label: string }[] = [
    { id: 'camel', label: 'camelCase' },
    { id: 'pascal', label: 'PascalCase' },
    { id: 'snake', label: 'snake_case' },
    { id: 'kebab', label: 'kebab-case' },
    { id: 'slug', label: 'slug' },
    { id: 'constant', label: 'CONSTANT_CASE' },
    { id: 'dot', label: 'dot.case' },
    { id: 'path', label: 'path/case' },
    { id: 'lower', label: 'lowercase' },
    { id: 'upper', label: 'UPPERCASE' },
    { id: 'title', label: 'Title Case' },
    { id: 'sentence', label: 'Sentence case' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {modes.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setActiveMode(m.id)}
            className={`rounded-md px-2.5 py-1.5 font-mono text-xs font-semibold ${
              activeMode === m.id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={7}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Converted</span>
            <button
              type="button"
              onClick={() => void copy(output, 'case')}
              className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-semibold"
            >
              {copiedKey === 'case' ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedKey === 'case' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <pre className="glass-recessed min-h-[158px] w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
            {output}
          </pre>
        </div>
      </div>
    </div>
  );
};
