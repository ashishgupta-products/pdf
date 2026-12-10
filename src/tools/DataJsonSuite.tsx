import React, { useState, useEffect, useMemo } from 'react';
import { Copy, Check, Download, RefreshCw } from 'lucide-react';
import { downloadBlob } from './toolUtils';
import type { DroppedPayload } from '../types/jellykit';

export type JsonMode =
  | 'studio'
  | 'validator'
  | 'minifier'
  | 'viewer'
  | 'sort-keys'
  | 'flatten'
  | 'unflatten'
  | 'escape'
  | 'unescape'
  | 'to-csv'
  | 'to-ts'
  | 'schema'
  | 'to-sql'
  | 'yaml-json'
  | 'jsonpath';

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>).sort(([a], [b]) =>
      a.localeCompare(b)
    );
    return Object.fromEntries(entries.map(([k, v]) => [k, sortKeysDeep(v)]));
  }
  return val;
}

function flattenObject(
  obj: unknown,
  prefix = '',
  out: Record<string, unknown> = {}
): Record<string, unknown> {
  if (Array.isArray(obj)) {
    obj.forEach((v, i) => flattenObject(v, prefix ? `${prefix}.${i}` : String(i), out));
  } else if (obj && typeof obj === 'object') {
    const entries = Object.entries(obj as Record<string, unknown>);
    if (entries.length === 0 && prefix) out[prefix] = {};
    entries.forEach(([k, v]) => flattenObject(v, prefix ? `${prefix}.${k}` : k, out));
  } else if (prefix) {
    out[prefix] = obj;
  }
  return out;
}

function unflattenObject(flat: Record<string, unknown>): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  for (const [path, value] of Object.entries(flat)) {
    const parts = path.split('.');
    let curr: Record<string, unknown> = root;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!curr[p] || typeof curr[p] !== 'object') curr[p] = {};
      curr = curr[p] as Record<string, unknown>;
    }
    curr[parts[parts.length - 1]] = value;
  }
  return root;
}

function inferTs(val: unknown, name = 'Root', defs: string[] = []): string {
  if (Array.isArray(val)) {
    if (val.length === 0) return 'unknown[]';
    return `${inferTs(val[0], `${name}Item`, defs)}[]`;
  }
  if (val === null) return 'null';
  if (typeof val === 'object') {
    const ifaceName = name.replace(/[^a-zA-Z0-9_]/g, '') || 'Item';
    const lines = Object.entries(val as Record<string, unknown>).map(([k, v]) => {
      const safeKey = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/.test(k) ? k : `"${k}"`;
      return `  ${safeKey}: ${inferTs(v, k[0].toUpperCase() + k.slice(1), defs)};`;
    });
    defs.push(`export interface ${ifaceName} {\n${lines.join('\n')}\n}`);
    return ifaceName;
  }
  return typeof val;
}

function inferSchema(val: unknown): Record<string, unknown> {
  if (Array.isArray(val)) {
    return {
      type: 'array',
      items: val.length > 0 ? inferSchema(val[0]) : {},
    };
  }
  if (val === null) return { type: 'null' };
  if (typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    return {
      type: 'object',
      properties: Object.fromEntries(entries.map(([k, v]) => [k, inferSchema(v)])),
      required: entries.map(([k]) => k),
    };
  }
  if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
  return { type: typeof val };
}

function toYaml(val: unknown, indent = 0): string {
  const pad = '  '.repeat(indent);
  if (Array.isArray(val)) {
    if (val.length === 0) return '[]';
    return val
      .map((item) => {
        if (item && typeof item === 'object') {
          const inner = toYaml(item, indent + 1).trimStart();
          return `${pad}- ${inner}`;
        }
        return `${pad}- ${toYaml(item, 0)}`;
      })
      .join('\n');
  }
  if (val && typeof val === 'object') {
    const entries = Object.entries(val as Record<string, unknown>);
    if (entries.length === 0) return '{}';
    return entries
      .map(([k, v]) => {
        if (v && typeof v === 'object') {
          return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
        }
        return `${pad}${k}: ${toYaml(v, 0)}`;
      })
      .join('\n');
  }
  if (typeof val === 'string') {
    return /[:#\-\n]/.test(val) || val === '' ? JSON.stringify(val) : val;
  }
  return String(val);
}

function parseSimpleYaml(src: string): unknown {
  const lines = src
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.trim().startsWith('#'));
  const parseScalar = (s: string): unknown => {
    const t = s.trim();
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null' || t === '~') return null;
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
      return t.slice(1, -1);
    }
    return t;
  };

  let idx = 0;
  const parseBlock = (minIndent: number): unknown => {
    const first = lines[idx];
    if (!first) return {};
    const isList = first.trimStart().startsWith('- ');
    if (isList) {
      const arr: unknown[] = [];
      while (idx < lines.length) {
        const line = lines[idx];
        const ind = line.search(/\S/);
        if (ind < minIndent || !line.trimStart().startsWith('- ')) break;
        const rest = line.trimStart().slice(2);
        idx++;
        if (rest.includes(':') && !rest.startsWith('"')) {
          const [k, ...vParts] = rest.split(':');
          const vStr = vParts.join(':').trim();
          const obj: Record<string, unknown> = {
            [k.trim()]: vStr ? parseScalar(vStr) : parseBlock(ind + 2),
          };
          while (idx < lines.length && lines[idx].search(/\S/) > ind && !lines[idx].trimStart().startsWith('- ')) {
            const sub = lines[idx].trimStart();
            const [sk, ...sv] = sub.split(':');
            idx++;
            obj[sk.trim()] = sv.join(':').trim()
              ? parseScalar(sv.join(':'))
              : parseBlock(ind + 4);
          }
          arr.push(obj);
        } else {
          arr.push(parseScalar(rest));
        }
      }
      return arr;
    }

    const obj: Record<string, unknown> = {};
    while (idx < lines.length) {
      const line = lines[idx];
      const ind = line.search(/\S/);
      if (ind < minIndent || line.trimStart().startsWith('- ')) break;
      const colonIdx = line.indexOf(':');
      if (colonIdx === -1) {
        idx++;
        continue;
      }
      const key = line.slice(0, colonIdx).trim();
      const valStr = line.slice(colonIdx + 1).trim();
      idx++;
      if (valStr) {
        obj[key] = parseScalar(valStr);
      } else if (idx < lines.length && lines[idx].search(/\S/) > ind) {
        obj[key] = parseBlock(lines[idx].search(/\S/));
      } else {
        obj[key] = null;
      }
    }
    return obj;
  };

  return parseBlock(0);
}

function evalJsonPath(root: unknown, expr: string): unknown {
  const clean = expr.trim().replace(/^\$\.?/, '');
  if (!clean) return root;
  const tokens = clean.split('.').flatMap((part) => {
    const m = part.match(/^([^[]+)\[(\*|\d+)\]$/);
    return m ? [m[1], `[${m[2]}]`] : [part];
  });

  let current: unknown[] = [root];
  for (const tok of tokens) {
    if (tok === '[*]') {
      current = current.flatMap((c) => (Array.isArray(c) ? c : []));
    } else if (/^\[\d+\]$/.test(tok)) {
      const i = parseInt(tok.slice(1, -1), 10);
      current = current
        .map((c) => (Array.isArray(c) ? c[i] : undefined))
        .filter((x) => x !== undefined);
    } else {
      current = current
        .map((c) =>
          c && typeof c === 'object' ? (c as Record<string, unknown>)[tok] : undefined
        )
        .filter((x) => x !== undefined);
    }
  }
  return current.length === 1 ? current[0] : current;
}

const JsonTreeNode: React.FC<{ label?: string; value: unknown; depth?: number }> = ({
  label,
  value,
  depth = 0,
}) => {
  const [open, setOpen] = useState(depth < 2);
  const isObj = value !== null && typeof value === 'object';

  if (!isObj) {
    return (
      <div className="font-mono text-xs py-0.5" style={{ paddingLeft: depth * 14 }}>
        {label !== undefined && <span className="text-[var(--accent)]">{label}: </span>}
        <span className="text-[var(--text-primary)]">{JSON.stringify(value)}</span>
      </div>
    );
  }

  const entries = Array.isArray(value)
    ? value.map((v, i) => [String(i), v] as const)
    : Object.entries(value as Record<string, unknown>);

  return (
    <div style={{ paddingLeft: depth * 14 }} className="font-mono text-xs">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="py-0.5 text-left hover:underline"
      >
        <span className="text-[var(--text-muted)] mr-1">{open ? '▾' : '▸'}</span>
        {label !== undefined && <span className="font-semibold">{label}: </span>}
        <span className="text-[var(--text-muted)]">
          {Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`}
        </span>
      </button>
      {open &&
        entries.map(([k, v]) => (
          <JsonTreeNode key={k} label={k} value={v} depth={depth + 1} />
        ))}
    </div>
  );
};

const SAMPLE_JSON = `{
  "store": {
    "name": "Jellykit Atelier",
    "books": [
      { "title": "Dieter Rams: Ten Principles", "price": 45, "inStock": true },
      { "title": "The Design of Everyday Things", "price": 22, "inStock": true }
    ]
  }
}`;

export const JsonWorkbenchTool: React.FC<{
  defaultMode?: JsonMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultMode = 'studio', initialPayload, onRecordFile }) => {
  const [mode, setMode] = useState<JsonMode>(defaultMode);
  const [input, setInput] = useState(SAMPLE_JSON);
  const [yamlText, setYamlText] = useState('');
  const [jsonPath, setJsonPath] = useState('$.store.books[*].title');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (initialPayload?.text) setInput(initialPayload.text);
    else if (initialPayload?.file) {
      onRecordFile(initialPayload.file);
      void initialPayload.file.text().then(setInput);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.text]);

  const parsed = useMemo(() => {
    try {
      return { ok: true as const, value: JSON.parse(input) as unknown, err: null };
    } catch (e) {
      return {
        ok: false as const,
        value: null,
        err: e instanceof Error ? e.message : 'Invalid JSON',
      };
    }
  }, [input]);

  const output = useMemo(() => {
    if (mode === 'escape') return JSON.stringify(input);
    if (mode === 'unescape') {
      try {
        return String(JSON.parse(input));
      } catch {
        return 'Enter a valid JSON string literal (e.g. "hello\\nworld").';
      }
    }
    if (!parsed.ok) return parsed.err;
    const v = parsed.value;

    switch (mode) {
      case 'minifier':
        return JSON.stringify(v);
      case 'sort-keys':
        return JSON.stringify(sortKeysDeep(v), null, 2);
      case 'flatten':
        return JSON.stringify(flattenObject(v), null, 2);
      case 'unflatten':
        return v && typeof v === 'object' && !Array.isArray(v)
          ? JSON.stringify(unflattenObject(v as Record<string, unknown>), null, 2)
          : 'Provide a flat JSON object.';
      case 'to-ts': {
        const defs: string[] = [];
        inferTs(v, 'Root', defs);
        return defs.join('\n\n');
      }
      case 'schema':
        return JSON.stringify(
          { $schema: 'https://json-schema.org/draft/2020-12/schema', ...inferSchema(v) },
          null,
          2
        );
      case 'to-csv': {
        const arr = Array.isArray(v) ? v : [v];
        const flatRows = arr.map((r) => flattenObject(r));
        const keys = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));
        const header = keys.join(',');
        const body = flatRows
          .map((r) => keys.map((k) => JSON.stringify(r[k] ?? '')).join(','))
          .join('\n');
        return `${header}\n${body}`;
      }
      case 'to-sql': {
        const arr = Array.isArray(v) ? v : [v];
        const flatRows = arr.map((r) => flattenObject(r));
        const keys = Array.from(new Set(flatRows.flatMap((r) => Object.keys(r))));
        return flatRows
          .map((r) => {
            const cols = keys.map((k) => k.replace(/[^a-zA-Z0-9_]/g, '_')).join(', ');
            const vals = keys
              .map((k) => `'${String(r[k] ?? '').replace(/'/g, "''")}'`)
              .join(', ');
            return `INSERT INTO items (${cols}) VALUES (${vals});`;
          })
          .join('\n');
      }
      case 'yaml-json':
        return toYaml(v);
      case 'jsonpath':
        return JSON.stringify(evalJsonPath(v, jsonPath), null, 2);
      default:
        return JSON.stringify(v, null, 2);
    }
  }, [mode, input, parsed, jsonPath]);

  const savedBytes = parsed.ok
    ? input.length - JSON.stringify(parsed.value).length
    : 0;

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {(
            [
              ['studio', 'Format'],
              ['minifier', 'Minify'],
              ['viewer', 'Tree'],
              ['sort-keys', 'Sort Keys'],
              ['flatten', 'Flatten'],
              ['unflatten', 'Unflatten'],
              ['yaml-json', 'YAML'],
              ['to-csv', 'CSV'],
              ['to-ts', 'TypeScript'],
              ['schema', 'Schema'],
              ['to-sql', 'SQL'],
              ['jsonpath', 'JSONPath'],
              ['escape', 'Escape'],
              ['unescape', 'Unescape'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
              className={`rounded px-2.5 py-1 text-[11px] font-medium ${
                mode === id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`font-mono text-[11px] font-semibold ${
              parsed.ok ? 'text-[var(--led-green)]' : 'text-[var(--accent)]'
            }`}
          >
            {parsed.ok
              ? mode === 'minifier'
                ? `VALID · SAVES ${savedBytes} B`
                : 'VALID JSON'
              : 'SYNTAX ERROR'}
          </span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(output);
              setCopied(true);
              setTimeout(() => setCopied(false), 1200);
            }}
            className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs"
          >
            {copied ? <Check className="h-3 w-3 text-[var(--led-green)]" /> : <Copy className="h-3 w-3" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {mode === 'jsonpath' && (
        <input
          type="text"
          value={jsonPath}
          onChange={(e) => setJsonPath(e.target.value)}
          placeholder="$.store.books[*].title"
          className="glass-recessed w-full rounded-md px-3.5 py-2 font-mono text-xs focus:outline-none"
        />
      )}

      {mode === 'yaml-json' && (
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={yamlText}
            onChange={(e) => setYamlText(e.target.value)}
            placeholder="Or paste single-line/simple YAML here and click Parse YAML → JSON"
            className="glass-recessed flex-1 rounded px-3 py-1.5 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setInput(JSON.stringify(parseSimpleYaml(yamlText || output), null, 2))}
            className="glass-pill rounded px-3 py-1.5 text-xs font-medium"
          >
            YAML → JSON
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          rows={14}
          spellCheck={false}
          className="glass-recessed rounded-md p-4 font-mono text-xs leading-relaxed focus:outline-none"
        />

        {mode === 'viewer' && parsed.ok ? (
          <div className="glass-recessed rounded-md p-4 overflow-auto max-h-[340px]">
            <JsonTreeNode value={parsed.value} />
          </div>
        ) : (
          <textarea
            readOnly
            value={output}
            rows={14}
            spellCheck={false}
            className="glass-recessed rounded-md p-4 font-mono text-xs leading-relaxed focus:outline-none"
          />
        )}
      </div>
    </div>
  );
};

/* ---------------- 2. JSON DIFF (KEY-ORDER INSENSITIVE) ---------------- */
function diffJson(a: unknown, b: unknown, path = '$', diffs: string[] = []): string[] {
  if (a === b) return diffs;
  if (
    typeof a !== typeof b ||
    a === null ||
    b === null ||
    typeof a !== 'object' ||
    Array.isArray(a) !== Array.isArray(b)
  ) {
    diffs.push(`CHANGED ${path}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`);
    return diffs;
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    const max = Math.max(a.length, b.length);
    for (let i = 0; i < max; i++) {
      if (i >= a.length) diffs.push(`ADDED ${path}[${i}]: ${JSON.stringify(b[i])}`);
      else if (i >= b.length) diffs.push(`REMOVED ${path}[${i}]: ${JSON.stringify(a[i])}`);
      else diffJson(a[i], b[i], `${path}[${i}]`, diffs);
    }
    return diffs;
  }

  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keys = Array.from(new Set([...Object.keys(objA), ...Object.keys(objB)])).sort();
  for (const k of keys) {
    const p = `${path}.${k}`;
    if (!(k in objA)) diffs.push(`ADDED ${p}: ${JSON.stringify(objB[k])}`);
    else if (!(k in objB)) diffs.push(`REMOVED ${p}: ${JSON.stringify(objA[k])}`);
    else diffJson(objA[k], objB[k], p, diffs);
  }
  return diffs;
}

export const JsonDiffTool: React.FC = () => {
  const [a, setA] = useState('{\n  "version": 1,\n  "theme": "glass",\n  "local": true\n}');
  const [b, setB] = useState('{\n  "local": true,\n  "theme": "braun",\n  "tools": 75\n}');

  const diffs = useMemo(() => {
    try {
      return { ok: true as const, list: diffJson(JSON.parse(a), JSON.parse(b)) };
    } catch {
      return { ok: false as const, list: ['Invalid JSON in one of the editors.'] };
    }
  }, [a, b]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <textarea
          value={a}
          onChange={(e) => setA(e.target.value)}
          rows={9}
          spellCheck={false}
          className="glass-recessed rounded-md p-3 font-mono text-xs focus:outline-none"
        />
        <textarea
          value={b}
          onChange={(e) => setB(e.target.value)}
          rows={9}
          spellCheck={false}
          className="glass-recessed rounded-md p-3 font-mono text-xs focus:outline-none"
        />
      </div>

      <div className="glass-recessed rounded-md p-4 space-y-1.5 font-mono text-xs">
        <div className="text-[10px] uppercase text-[var(--text-muted)]">
          Diff Result (Key Order Ignored)
        </div>
        {diffs.ok && diffs.list.length === 0 ? (
          <div className="text-[var(--led-green)]">Objects are semantically identical ✓</div>
        ) : (
          diffs.list.map((d, i) => (
            <div
              key={i}
              className={
                d.startsWith('ADDED')
                  ? 'text-[var(--led-green)]'
                  : d.startsWith('REMOVED')
                    ? 'text-rose-500'
                    : 'text-[var(--accent)]'
              }
            >
              {d}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- 3. MOCK DATA & MOCK CSV GENERATOR ---------------- */
const FIRST_NAMES = ['Ada', 'Alan', 'Grace', 'Linus', 'Margaret', 'Tim', 'Ken', 'Barbara'];
const LAST_NAMES = ['Lovelace', 'Turing', 'Hopper', 'Torvalds', 'Hamilton', 'Berners', 'Thompson', 'Liskov'];
const ROLES = ['Admin', 'Editor', 'Engineer', 'Analyst', 'Designer'];

export const MockDataGeneratorTool: React.FC<{
  defaultFormat?: 'json' | 'csv' | 'sql' | 'ts';
}> = ({ defaultFormat = 'json' }) => {
  const [schema, setSchema] = useState<'users' | 'orders' | 'products'>('users');
  const [count, setCount] = useState(12);
  const [format, setFormat] = useState<'json' | 'csv' | 'sql' | 'ts'>(defaultFormat);
  const [seed, setSeed] = useState(1);

  useEffect(() => {
    setFormat(defaultFormat);
  }, [defaultFormat]);

  const records = useMemo(() => {
    void seed;
    return Array.from({ length: count }, (_, i) => {
      const fn = FIRST_NAMES[(i + seed) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(i * 3 + seed) % LAST_NAMES.length];
      if (schema === 'users') {
        return {
          id: i + 1,
          name: `${fn} ${ln}`,
          email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i + 1}@example.com`,
          role: ROLES[(i + seed) % ROLES.length],
          active: i % 4 !== 0,
        };
      }
      if (schema === 'orders') {
        return {
          orderId: `ORD-${1000 + i}`,
          customer: `${fn} ${ln}`,
          amountUsd: Number((25 + ((i * 37 + seed * 13) % 450)).toFixed(2)),
          paid: i % 5 !== 0,
        };
      }
      return {
        sku: `SKU-${200 + i}`,
        product: `Module ${String.fromCharCode(65 + (i % 26))}-${i + 1}`,
        price: 19 + ((i * 11 + seed * 7) % 180),
        inStock: i % 3 !== 0,
      };
    });
  }, [schema, count, seed]);

  const output = useMemo(() => {
    if (format === 'json') return JSON.stringify(records, null, 2);
    const keys = Object.keys(records[0] ?? {});
    if (format === 'csv') {
      return [
        keys.join(','),
        ...records.map((r) => keys.map((k) => JSON.stringify((r as Record<string, unknown>)[k])).join(',')),
      ].join('\n');
    }
    if (format === 'sql') {
      return records
        .map((r) => {
          const vals = keys
            .map((k) => `'${String((r as Record<string, unknown>)[k]).replace(/'/g, "''")}'`)
            .join(', ');
          return `INSERT INTO ${schema} (${keys.join(', ')}) VALUES (${vals});`;
        })
        .join('\n');
    }
    const defs: string[] = [];
    inferTs(records[0], schema[0].toUpperCase() + schema.slice(1, -1), defs);
    return `${defs.join('\n')}\n\nexport const mock${schema}: ${schema[0].toUpperCase() + schema.slice(1, -1)}[] = ${JSON.stringify(records, null, 2)};`;
  }, [records, format, schema]);

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={schema}
            onChange={(e) => setSchema(e.target.value as 'users' | 'orders' | 'products')}
            className="glass-pill rounded px-3 py-1.5 text-xs bg-transparent"
          >
            <option value="users" className="bg-[var(--surface-plate)]">Users</option>
            <option value="orders" className="bg-[var(--surface-plate)]">Orders</option>
            <option value="products" className="bg-[var(--surface-plate)]">Products</option>
          </select>
          <input
            type="number"
            min={1}
            max={500}
            value={count}
            onChange={(e) => setCount(Math.min(500, Math.max(1, Number(e.target.value))))}
            className="glass-pill w-20 rounded px-2.5 py-1.5 text-xs bg-transparent"
          />
          {(['json', 'csv', 'sql', 'ts'] as const).map((fmt) => (
            <button
              key={fmt}
              type="button"
              onClick={() => setFormat(fmt)}
              className={`rounded px-2.5 py-1.5 font-mono text-[11px] uppercase ${
                format === fmt ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {fmt}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="glass-pill inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Regenerate
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                new Blob([output], { type: 'text/plain' }),
                `mock-${schema}.${format}`
              )
            }
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download
          </button>
        </div>
      </div>

      <textarea
        readOnly
        rows={14}
        value={output}
        className="glass-recessed w-full rounded-md p-4 font-mono text-xs focus:outline-none"
      />
    </div>
  );
};
