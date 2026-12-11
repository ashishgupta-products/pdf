import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Copy, Check, Download, Play, RefreshCw } from 'lucide-react';
import { downloadBlob, canvasToBlob } from './toolUtils';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. SQL FORMATTER & MINIFIER ---------------- */
const SQL_CLAUSE_KEYWORDS = [
  'SELECT', 'FROM', 'WHERE', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'JOIN',
  'ON', 'GROUP BY', 'HAVING', 'ORDER BY', 'LIMIT', 'OFFSET', 'INSERT INTO', 'VALUES',
  'UPDATE', 'SET', 'DELETE FROM', 'CREATE TABLE', 'UNION ALL', 'UNION', 'AND', 'OR',
];

function formatSqlText(sql: string, upper: boolean): string {
  let clean = sql.replace(/\s+/g, ' ').trim();
  const sorted = [...SQL_CLAUSE_KEYWORDS].sort((a, b) => b.length - a.length);
  for (const kw of sorted) {
    const re = new RegExp(`\\b${kw.replace(/\s+/g, '\\s+')}\\b`, 'gi');
    clean = clean.replace(re, (m) => {
      const text = upper ? kw : m.toLowerCase();
      if (kw === 'AND' || kw === 'OR') return `\n  ${text}`;
      return `\n${text}`;
    });
  }
  return clean.replace(/^\n+/, '').replace(/,\s*/g, ',\n  ');
}

function minifySqlText(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export const SqlFormatterTool: React.FC<{ mode: 'format' | 'minify' }> = ({ mode }) => {
  const [sql, setSql] = useState(
    "select u.id, u.email, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = true and u.created_at >= '2026-01-01' group by u.id, u.email order by orders desc limit 25;"
  );
  const [dialect, setDialect] = useState('PostgreSQL');
  const [uppercaseKw, setUppercaseKw] = useState(true);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(
    () => (mode === 'minify' ? minifySqlText(sql) : formatSqlText(sql, uppercaseKw)),
    [sql, mode, uppercaseKw]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <select
            value={dialect}
            onChange={(e) => setDialect(e.target.value)}
            className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent"
          >
            {['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server'].map((d) => (
              <option key={d} value={d} className="bg-white dark:bg-slate-900">{d}</option>
            ))}
          </select>
          {mode === 'format' && (
            <button
              type="button"
              onClick={() => setUppercaseKw((v) => !v)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                uppercaseKw ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              UPPERCASE Keywords
            </button>
          )}
        </div>
        <button
          type="button"
          onClick={() => void copy(output, 'sql')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'sql' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'sql' ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={10}
          value={sql}
          onChange={(e) => setSql(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)] overflow-auto">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 2. SQL INSERT & IN CLAUSE GENERATORS ---------------- */
export const SqlInsertInGeneratorTool: React.FC<{ mode: 'insert' | 'in-clause' }> = ({ mode }) => {
  const [table, setTable] = useState('users');
  const [dialect, setDialect] = useState<'PostgreSQL' | 'MySQL' | 'SQLite' | 'SQL Server'>('PostgreSQL');
  const [quoteItems, setQuoteItems] = useState(true);
  const [dedupe, setDedupe] = useState(true);
  const [input, setInput] = useState(
    mode === 'insert'
      ? JSON.stringify(
          [
            { id: 1, name: 'Alice', role: 'admin' },
            { id: 2, name: 'Bob', role: 'developer' },
          ],
          null,
          2
        )
      : 'usr_101\nusr_102\nusr_103\nusr_102'
  );
  const { copiedKey, copy } = useCopyFlag();

  const quoteIdent = (id: string) =>
    dialect === 'MySQL' ? `\`${id}\`` : dialect === 'SQL Server' ? `[${id}]` : `"${id}"`;

  const sqlVal = (v: unknown): string => {
    if (v === null || v === undefined) return 'NULL';
    if (typeof v === 'number' || typeof v === 'boolean') return String(v);
    return `'${String(v).replace(/'/g, "''")}'`;
  };

  const output = useMemo(() => {
    if (mode === 'in-clause') {
      let items = input
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (dedupe) items = Array.from(new Set(items));
      const formatted = items.map((item) =>
        quoteItems ? `'${item.replace(/'/g, "''")}'` : item
      );
      return `IN (${formatted.join(', ')})`;
    }

    try {
      const parsed = JSON.parse(input) as Record<string, unknown>[];
      if (!Array.isArray(parsed) || parsed.length === 0) return '-- Provide a non-empty JSON array of objects';
      const cols = Array.from(new Set(parsed.flatMap((row) => Object.keys(row))));
      const colSql = cols.map(quoteIdent).join(', ');
      const valuesSql = parsed
        .map((row) => `  (${cols.map((c) => sqlVal(row[c])).join(', ')})`)
        .join(',\n');
      return `INSERT INTO ${quoteIdent(table || 'records')} (${colSql})\nVALUES\n${valuesSql};`;
    } catch (e) {
      return `-- JSON parse error: ${e instanceof Error ? e.message : 'Invalid JSON'}`;
    }
  }, [mode, input, table, dialect, quoteItems, dedupe]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {mode === 'insert' ? (
            <>
              <input
                type="text"
                value={table}
                onChange={(e) => setTable(e.target.value)}
                placeholder="Table name"
                className="glass-recessed rounded-md px-3 py-1.5 font-mono text-xs w-36"
              />
              <select
                value={dialect}
                onChange={(e) => setDialect(e.target.value as typeof dialect)}
                className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent"
              >
                {(['PostgreSQL', 'MySQL', 'SQLite', 'SQL Server'] as const).map((d) => (
                  <option key={d} value={d} className="bg-white dark:bg-slate-900">{d}</option>
                ))}
              </select>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setQuoteItems((v) => !v)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  quoteItems ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                Quote strings
              </button>
              <button
                type="button"
                onClick={() => setDedupe((v) => !v)}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                  dedupe ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                Deduplicate
              </button>
            </>
          )}
        </div>
        <button
          type="button"
          onClick={() => void copy(output, 'sqlgen')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'sqlgen' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'sqlgen' ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)] overflow-auto">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 3. YAML FORMATTER & XML FORMATTER/VALIDATOR ---------------- */
function parseSimpleYaml(yaml: string): unknown {
  const lines = yaml.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#'));
  const root: Record<string, unknown> = {};
  let currArr: unknown[] | null = null;
  let currKey = '';
  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.startsWith('- ')) {
      const val = trimmed.slice(2).trim();
      if (currArr) currArr.push(parseScalar(val));
      continue;
    }
    const colon = trimmed.indexOf(':');
    if (colon === -1) throw new Error(`Invalid YAML line: "${trimmed}"`);
    const k = trimmed.slice(0, colon).trim();
    const rest = trimmed.slice(colon + 1).trim();
    if (!rest) {
      currArr = [];
      currKey = k;
      root[currKey] = currArr;
    } else {
      currArr = null;
      root[k] = parseScalar(rest);
    }
  }
  return root;
}

function parseScalar(v: string): unknown {
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v === 'null' || v === '~') return null;
  if (/^-?\d+(\.\d+)?$/.test(v)) return Number(v);
  return v.replace(/^["']|["']$/g, '');
}

export const YamlFormatterTool: React.FC = () => {
  const [yaml, setYaml] = useState('name: jellykit\nversion: 2\nlocalOnly: true\ncategories:\n  - images\n  - pdf\n  - developer');
  const { copiedKey, copy } = useCopyFlag();

  const parsed = useMemo(() => {
    try {
      const obj = parseSimpleYaml(yaml);
      return { ok: true as const, json: JSON.stringify(obj, null, 2) };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : 'YAML syntax error' };
    }
  }, [yaml]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span
          className={`rounded-full px-3 py-1 text-xs font-semibold ${
            parsed.ok
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
          }`}
        >
          {parsed.ok ? 'Valid YAML' : 'YAML Error'}
        </span>
        {parsed.ok && (
          <button
            type="button"
            onClick={() => void copy(parsed.json, 'yml')}
            className="glass-pill inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-semibold"
          >
            {copiedKey === 'yml' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy JSON
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={yaml}
          onChange={(e) => setYaml(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">
          {parsed.ok ? parsed.json : parsed.error}
        </pre>
      </div>
    </div>
  );
};

function formatXmlString(xml: string, indentSize = 2): string {
  const reg = /(>)(<)(\/*)/g;
  const formatted = xml.replace(/>\s+</g, '><').replace(reg, '$1\n$2$3');
  let pad = 0;
  return formatted
    .split('\n')
    .map((line) => {
      let indent = 0;
      if (line.match(/.+<\/\w[^>]*>$/)) indent = 0;
      else if (line.match(/^<\/\w/)) {
        if (pad > 0) pad -= 1;
      } else if (line.match(/^<\w([^>]*[^/])?>.*$/)) indent = 1;
      const out = ' '.repeat(pad * indentSize) + line;
      pad += indent;
      return out;
    })
    .join('\n');
}

export const XmlFormatterTool: React.FC<{ mode: 'format' | 'validate' }> = ({ mode }) => {
  const [xml, setXml] = useState('<jellykit version="2.0"><category id="developer"><tool>Regex Tester</tool><tool>JWT Decoder</tool></category></jellykit>');
  const [minify, setMinify] = useState(false);
  const { copiedKey, copy } = useCopyFlag();

  const check = useMemo(() => {
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const errNode = doc.querySelector('parsererror');
    if (errNode) {
      return { ok: false as const, error: errNode.textContent ?? 'Invalid XML' };
    }
    const out = minify ? xml.replace(/>\s+</g, '><').trim() : formatXmlString(xml);
    return { ok: true as const, output: out };
  }, [xml, minify]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              check.ok
                ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'
            }`}
          >
            {check.ok ? 'Well-formed XML' : 'Malformed XML'}
          </span>
          {mode === 'format' && (
            <button
              type="button"
              onClick={() => setMinify((v) => !v)}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold ${
                minify ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {minify ? 'Minified' : 'Pretty'}
            </button>
          )}
        </div>
        {check.ok && (
          <button
            type="button"
            onClick={() => void copy(check.output, 'xml')}
            className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            {copiedKey === 'xml' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            Copy
          </button>
        )}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={9}
          value={xml}
          onChange={(e) => setXml(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre
          className={`glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap break-all ${
            check.ok ? 'text-[var(--text-primary)]' : 'text-rose-500'
          }`}
        >
          {check.ok ? check.output : check.error}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 4. HTML & CSS FORMATTERS / MINIFIERS ---------------- */
function formatCssText(css: string): string {
  return css
    .replace(/\s+/g, ' ')
    .replace(/\{\s*/g, ' {\n  ')
    .replace(/;\s*/g, ';\n  ')
    .replace(/\s*\}\s*/g, '\n}\n\n')
    .replace(/\n  \n\}/g, '\n}')
    .trim();
}

function minifyCssText(css: string): string {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*([{}:;,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
}

export const HtmlCssFormatTool: React.FC<{
  lang: 'html' | 'css';
  mode: 'format' | 'minify';
}> = ({ lang, mode }) => {
  const [code, setCode] = useState(
    lang === 'html'
      ? '<div class="card"><h2>Jellykit</h2><p>100% local processing.</p></div>'
      : '.card { display: flex; gap: 12px; padding: 16px; border-radius: 8px; }\n.card h2 { color: #eb5219; }'
  );
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    if (lang === 'css') return mode === 'minify' ? minifyCssText(code) : formatCssText(code);
    if (mode === 'minify') {
      return code
        .replace(/<!--[\s\S]*?-->/g, '')
        .replace(/>\s+</g, '><')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    return formatXmlString(code, 2);
  }, [code, lang, mode]);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => void copy(output, 'hc')}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-semibold"
        >
          {copiedKey === 'hc' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'hc' ? 'Copied' : 'Copy Output'}
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <textarea
          rows={10}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
        />
        <pre className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)] overflow-auto">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 5. SANDBOXED PLAYGROUNDS & MOCK JSON ---------------- */
export const WebPlaygroundTool: React.FC<{ mode: 'html' | 'css' }> = ({ mode }) => {
  const [html, setHtml] = useState('<div class="box">\n  <h2>Hello Jellykit</h2>\n  <button id="btn">Click me</button>\n</div>');
  const [css, setCss] = useState(
    'body { font-family: system-ui; padding: 24px; background: #f3f2ee; }\n.box { background: #fff; border: 1px solid #c6c3ba; border-radius: 10px; padding: 20px; }\nbutton { background: #eb5219; color: #fff; border: 0; border-radius: 6px; padding: 8px 14px; cursor: pointer; }'
  );
  const [js, setJs] = useState(
    mode === 'html'
      ? "document.getElementById('btn')?.addEventListener('click', () => { alert('Runs locally in sandbox!'); });"
      : ''
  );

  const srcDoc = `<!doctype html><html><head><style>${css}</style></head><body>${html}<script>${js}</script></body></html>`;

  return (
    <div className="space-y-4">
      <div className={`grid grid-cols-1 ${mode === 'html' ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-3`}>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">HTML</span>
          <textarea
            rows={8}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">CSS</span>
          <textarea
            rows={8}
            value={css}
            onChange={(e) => setCss(e.target.value)}
            className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)]"
          />
        </label>
        {mode === 'html' && (
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">JS</span>
            <textarea
              rows={8}
              value={js}
              onChange={(e) => setJs(e.target.value)}
              className="glass-recessed w-full rounded-lg p-3 font-mono text-xs text-[var(--text-primary)]"
            />
          </label>
        )}
      </div>

      <div className="glass-recessed rounded-lg overflow-hidden">
        <div className="border-b border-[var(--border-plate)] px-3 py-1.5 font-mono text-[10px] uppercase text-[var(--text-muted)]">
          Sandboxed Live Preview
        </div>
        <iframe title="Sandbox Preview" sandbox="allow-scripts allow-modals" srcDoc={srcDoc} className="h-64 w-full bg-white" />
      </div>
    </div>
  );
};

export const JsPlaygroundTool: React.FC = () => {
  const [code, setCode] = useState(
    'const nums = [1, 2, 3, 4, 5];\nconst squared = nums.map((n) => n * n);\nconsole.log("Squared:", squared);\nreturn squared.reduce((a, b) => a + b, 0);'
  );
  const [logs, setLogs] = useState<string[]>([]);
  const [ret, setRet] = useState<string>('');
  const [err, setErr] = useState<string>('');

  const runCode = () => {
    const captured: string[] = [];
    const fakeConsole = {
      log: (...args: unknown[]) => captured.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
      warn: (...args: unknown[]) => captured.push('[warn] ' + args.map(String).join(' ')),
      error: (...args: unknown[]) => captured.push('[error] ' + args.map(String).join(' ')),
    };
    setErr('');
    try {
      const fn = new Function('console', code) as (c: typeof fakeConsole) => unknown;
      const result = fn(fakeConsole);
      setLogs(captured);
      setRet(result === undefined ? 'undefined' : JSON.stringify(result, null, 2));
    } catch (e) {
      setLogs(captured);
      setErr(e instanceof Error ? e.message : 'Execution error');
    }
  };

  useEffect(() => {
    runCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={runCode}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Play className="h-3.5 w-3.5" />
          Run Script
        </button>
      </div>
      <textarea
        rows={8}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)] focus:outline-none"
      />
      <div className="glass-recessed rounded-lg p-3.5 space-y-2 font-mono text-xs">
        <div className="text-[10px] uppercase text-[var(--text-muted)]">Console &amp; Return Value</div>
        {err && <div className="text-rose-500">{err}</div>}
        {logs.map((l, i) => (
          <div key={i} className="text-[var(--text-primary)]">{l}</div>
        ))}
        {!err && <div className="text-[var(--accent)]">↳ {ret}</div>}
      </div>
    </div>
  );
};

export const MockJsonTool: React.FC = () => {
  const [count, setCount] = useState(5);
  const [fields, setFields] = useState('id:uuid\nname:name\nemail:email\nrole:role\ncreatedAt:isoDate');
  const [output, setOutput] = useState('');
  const { copiedKey, copy } = useCopyFlag();

  const generate = () => {
    const first = ['Ada', 'Linus', 'Grace', 'Alan', 'Margaret', 'Ken', 'Barbara', 'Tim'];
    const last = ['Lovelace', 'Torvalds', 'Hopper', 'Turing', 'Hamilton', 'Thompson', 'Liskov', 'Berners-Lee'];
    const roles = ['admin', 'developer', 'viewer', 'editor'];
    const defs = fields
      .split(/\r?\n/)
      .map((l) => l.trim().split(':'))
      .filter(([k]) => k);
    const rows = Array.from({ length: count }, (_, idx) => {
      const f = first[idx % first.length];
      const l = last[(idx * 3) % last.length];
      const obj: Record<string, unknown> = {};
      for (const [key, kind = 'string'] of defs) {
        if (kind === 'uuid') obj[key] = crypto.randomUUID();
        else if (kind === 'name') obj[key] = `${f} ${l}`;
        else if (kind === 'email') obj[key] = `${f.toLowerCase()}.${l.toLowerCase()}@example.com`;
        else if (kind === 'role') obj[key] = roles[idx % roles.length];
        else if (kind === 'isoDate') obj[key] = new Date(Date.now() - idx * 86400000).toISOString();
        else if (kind === 'number') obj[key] = Math.floor(Math.random() * 1000);
        else if (kind === 'boolean') obj[key] = idx % 2 === 0;
        else obj[key] = `${key}_${idx + 1}`;
      }
      return obj;
    });
    setOutput(JSON.stringify(rows, null, 2));
  };

  useEffect(() => {
    generate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
          <span>Rows</span>
          <input
            type="number"
            min={1}
            max={100}
            value={count}
            onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value))))}
            className="glass-recessed w-16 rounded-md px-2 py-1.5 font-mono text-xs text-center"
          />
        </label>
        <button
          type="button"
          onClick={generate}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Generate
        </button>
        <button
          type="button"
          onClick={() => void copy(output, 'mj')}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold"
        >
          {copiedKey === 'mj' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          Copy JSON
        </button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <textarea
          rows={9}
          value={fields}
          onChange={(e) => setFields(e.target.value)}
          placeholder="field:type (uuid, name, email, role, isoDate, number, boolean)"
          className="lg:col-span-4 glass-recessed rounded-lg p-3 font-mono text-xs"
        />
        <pre className="lg:col-span-8 glass-recessed rounded-lg p-3 font-mono text-xs max-h-80 overflow-auto text-[var(--text-primary)]">
          {output}
        </pre>
      </div>
    </div>
  );
};

/* ---------------- 6. CRON HELPER & UNIX TIMESTAMP ---------------- */
function matchesCronField(expr: string, val: number, min: number, max: number): boolean {
  if (expr === '*') return true;
  return expr.split(',').some((part) => {
    const [range, stepStr] = part.split('/');
    const step = stepStr ? Math.max(1, parseInt(stepStr, 10)) : 1;
    if (range === '*') return (val - min) % step === 0;
    if (range.includes('-')) {
      const [a, b] = range.split('-').map(Number);
      return val >= a && val <= b && (val - a) % step === 0;
    }
    const single = Number(range);
    return val === single && val >= min && val <= max;
  });
}

export const CronHelperTool: React.FC = () => {
  const [expr, setExpr] = useState('*/15 9-17 * * 1-5');

  const analysis = useMemo(() => {
    const parts = expr.trim().split(/\s+/);
    if (parts.length !== 5) return { ok: false as const, error: 'Cron must have 5 space-separated fields (min hour dom mon dow).' };
    const [minF, hourF, domF, monF, dowF] = parts;
    const summary = `Minute (${minF}), Hour (${hourF}), Day (${domF}), Month (${monF}), Weekday (${dowF})`;
    const runs: string[] = [];
    const cursor = new Date();
    cursor.setSeconds(0, 0);
    cursor.setMinutes(cursor.getMinutes() + 1);

    for (let i = 0; i < 40000 && runs.length < 8; i++) {
      if (
        matchesCronField(minF, cursor.getMinutes(), 0, 59) &&
        matchesCronField(hourF, cursor.getHours(), 0, 23) &&
        matchesCronField(domF, cursor.getDate(), 1, 31) &&
        matchesCronField(monF, cursor.getMonth() + 1, 1, 12) &&
        matchesCronField(dowF, cursor.getDay(), 0, 6)
      ) {
        runs.push(cursor.toLocaleString());
      }
      cursor.setMinutes(cursor.getMinutes() + 1);
    }
    return { ok: true as const, summary, runs };
  }, [expr]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {[
          { label: 'Every 5m', v: '*/5 * * * *' },
          { label: 'Hourly', v: '0 * * * *' },
          { label: 'Daily 09:00', v: '0 9 * * *' },
          { label: 'Weekdays 9–5', v: '*/15 9-17 * * 1-5' },
          { label: 'Monthly 1st', v: '0 0 1 * *' },
        ].map((p) => (
          <button key={p.label} type="button" onClick={() => setExpr(p.v)} className="glass-pill rounded px-2.5 py-1 text-xs font-medium">
            {p.label}
          </button>
        ))}
      </div>
      <input
        type="text"
        value={expr}
        onChange={(e) => setExpr(e.target.value)}
        className="glass-recessed w-full rounded-lg px-4 py-3 font-mono text-base font-bold text-[var(--text-primary)]"
      />
      {!analysis.ok ? (
        <div className="text-xs font-mono text-rose-500">{analysis.error}</div>
      ) : (
        <div className="space-y-3">
          <div className="glass-recessed rounded-lg p-3.5 text-xs font-semibold text-[var(--text-primary)]">
            {analysis.summary}
          </div>
          <div className="glass-recessed rounded-lg p-3.5 space-y-1.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Next Scheduled Runs</div>
            {analysis.runs.map((r, i) => (
              <div key={i} className="font-mono text-xs text-[var(--text-secondary)]">
                {i + 1}. {r}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const UnixTimestampMiniTool: React.FC = () => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const { copiedKey, copy } = useCopyFlag();

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);

  const sec = Math.floor(nowMs / 1000);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
      {[
        { label: 'Unix Seconds', val: String(sec), key: 's' },
        { label: 'Unix Milliseconds', val: String(nowMs), key: 'ms' },
        { label: 'ISO 8601 (UTC)', val: new Date(nowMs).toISOString(), key: 'iso' },
        { label: 'Local String', val: new Date(nowMs).toLocaleString(), key: 'loc' },
      ].map((item) => (
        <div key={item.key} className="glass-recessed rounded-lg p-4 flex items-center justify-between gap-2">
          <div>
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{item.label}</div>
            <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)] break-all">{item.val}</div>
          </div>
          <button type="button" onClick={() => void copy(item.val, item.key)} className="text-xs font-semibold text-[var(--accent)]">
            {copiedKey === item.key ? 'Copied' : 'Copy'}
          </button>
        </div>
      ))}
    </div>
  );
};

/* ---------------- 7. CODE TO IMAGE & OG IMAGE (1200x630) ---------------- */
export const CodeToImageTool: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [code, setCode] = useState(
    'export async function hashText(text: string) {\n  const data = new TextEncoder().encode(text);\n  const digest = await crypto.subtle.digest("SHA-256", data);\n  return Array.from(new Uint8Array(digest))\n    .map((b) => b.toString(16).padStart(2, "0"))\n    .join("");\n}'
  );
  const [title, setTitle] = useState('hash.ts');
  const [theme, setTheme] = useState<'obsidian' | 'sunset' | 'forest'>('obsidian');

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const lines = code.split('\n');
    const pad = 44;
    const lineH = 24;
    const w = 820;
    const h = Math.max(280, pad * 2 + 52 + lines.length * lineH);
    c.width = w;
    c.height = h;

    const grad = ctx.createLinearGradient(0, 0, w, h);
    if (theme === 'obsidian') {
      grad.addColorStop(0, '#2a2926');
      grad.addColorStop(1, '#181817');
    } else if (theme === 'sunset') {
      grad.addColorStop(0, '#eb5219');
      grad.addColorStop(1, '#7c2d12');
    } else {
      grad.addColorStop(0, '#0f766e');
      grad.addColorStop(1, '#134e4a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.fillStyle = '#141413';
    ctx.beginPath();
    ctx.roundRect(pad, pad, w - pad * 2, h - pad * 2, 14);
    ctx.fill();

    // Window dots
    ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(pad + 22 + i * 18, pad + 22, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = '#8b8880';
    ctx.font = '600 12px monospace';
    ctx.fillText(title, pad + 88, pad + 26);

    ctx.fillStyle = '#f2f0ea';
    ctx.font = '14px monospace';
    lines.forEach((line, idx) => {
      ctx.fillText(line, pad + 22, pad + 64 + idx * lineH);
    });
  }, [code, title, theme]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Window filename"
          className="glass-recessed rounded-md px-3 py-1.5 font-mono text-xs w-40"
        />
        <select
          value={theme}
          onChange={(e) => setTheme(e.target.value as typeof theme)}
          className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold bg-transparent"
        >
          <option value="obsidian" className="bg-white dark:bg-slate-900">Obsidian</option>
          <option value="sunset" className="bg-white dark:bg-slate-900">Braun Orange</option>
          <option value="forest" className="bg-white dark:bg-slate-900">Deep Teal</option>
        </select>
        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${title || 'code'}.png`);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download PNG
        </button>
      </div>
      <textarea
        rows={6}
        value={code}
        onChange={(e) => setCode(e.target.value)}
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-xs text-[var(--text-primary)]"
      />
      <canvas ref={canvasRef} className="w-full rounded-lg border border-[var(--border-plate)]" />
    </div>
  );
};

export const OgImageMakerTool: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [badge, setBadge] = useState('DEVELOPER TOOLS');
  const [heading, setHeading] = useState('Everything runs locally in your browser.');
  const [subtitle, setSubtitle] = useState('134 client-side formatters, decoders, and generators. Zero uploads.');
  const [domain, setDomain] = useState('jellykit.site/developer');
  const [accent, setAccent] = useState('#eb5219');

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    c.width = 1200;
    c.height = 630;

    ctx.fillStyle = '#181817';
    ctx.fillRect(0, 0, 1200, 630);

    ctx.fillStyle = accent;
    ctx.fillRect(72, 72, 16, 486);

    ctx.fillStyle = accent;
    ctx.font = '700 22px monospace';
    ctx.fillText(badge.toUpperCase(), 116, 130);

    ctx.fillStyle = '#f2f0ea';
    ctx.font = '700 62px sans-serif';
    const words = heading.split(' ');
    let line = '';
    let y = 235;
    for (const w of words) {
      const test = line ? `${line} ${w}` : w;
      if (ctx.measureText(test).width > 980) {
        ctx.fillText(line, 116, y);
        line = w;
        y += 76;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 116, y);

    ctx.fillStyle = '#a8a59c';
    ctx.font = '400 28px sans-serif';
    ctx.fillText(subtitle.slice(0, 80), 116, 455);

    ctx.fillStyle = '#f2f0ea';
    ctx.font = '600 24px monospace';
    ctx.fillText(domain, 116, 545);
  }, [badge, heading, subtitle, domain, accent]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <input type="text" value={badge} onChange={(e) => setBadge(e.target.value)} placeholder="Badge" className="glass-recessed rounded-md px-3 py-2 text-xs" />
        <input type="text" value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Domain" className="glass-recessed rounded-md px-3 py-2 text-xs font-mono" />
        <input type="color" value={accent} onChange={(e) => setAccent(e.target.value)} className="h-9 w-full rounded-md cursor-pointer" />
        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, 'og-image-1200x630.png');
          }}
          className="hw-primary inline-flex items-center justify-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download 1200×630 PNG
        </button>
      </div>
      <input type="text" value={heading} onChange={(e) => setHeading(e.target.value)} placeholder="Headline" className="glass-recessed w-full rounded-md px-3.5 py-2 text-sm font-semibold" />
      <input type="text" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} placeholder="Subtitle" className="glass-recessed w-full rounded-md px-3.5 py-2 text-xs" />
      <canvas ref={canvasRef} className="w-full rounded-lg border border-[var(--border-plate)]" />
    </div>
  );
};
