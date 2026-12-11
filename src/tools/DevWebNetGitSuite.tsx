import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Trash2, Send } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

/* ---------------- 1. URL / QUERY / UTM SUITE ---------------- */
const TRACKING_PARAMS = new Set([
  'utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
  'fbclid', 'gclid', 'dclid', 'msclkid', 'mc_cid', 'mc_eid', 'yclid', 'igshid', 'ref', 'ref_src',
]);

export const UrlSuiteTool: React.FC<{
  mode: 'parser' | 'url-cleaner' | 'utm-cleaner' | 'query-builder' | 'query-parser' | 'utm-builder';
}> = ({ mode }) => {
  const [urlInput, setUrlInput] = useState(
    'https://jellykit.site/developer/?tool=regex&utm_source=github&utm_medium=social&fbclid=IwAR123#all'
  );
  const [baseUrl, setBaseUrl] = useState('https://jellykit.site/developer/');
  const [pairs, setPairs] = useState<{ k: string; v: string }[]>([
    { k: 'utm_source', v: 'newsletter' },
    { k: 'utm_medium', v: 'email' },
    { k: 'utm_campaign', v: 'launch_2026' },
  ]);
  const { copiedKey, copy } = useCopyFlag();

  const parsed = useMemo(() => {
    try {
      const u = new URL(urlInput.trim());
      return { ok: true as const, u };
    } catch {
      return { ok: false as const };
    }
  }, [urlInput]);

  const builtUrl = useMemo(() => {
    const sp = new URLSearchParams();
    pairs.forEach(({ k, v }) => {
      if (k.trim()) sp.set(k.trim(), v);
    });
    const qs = sp.toString();
    if (mode === 'query-builder') return qs ? `?${qs}` : '';
    const cleanBase = baseUrl.trim().replace(/[?#].*$/, '');
    return qs ? `${cleanBase}?${qs}` : cleanBase;
  }, [pairs, baseUrl, mode]);

  const cleanedUrl = useMemo(() => {
    if (!parsed.ok) return '';
    const copyUrl = new URL(parsed.u.toString());
    for (const key of Array.from(copyUrl.searchParams.keys())) {
      if (
        mode === 'utm-cleaner'
          ? key.toLowerCase().startsWith('utm_')
          : TRACKING_PARAMS.has(key.toLowerCase()) || key.toLowerCase().startsWith('utm_')
      ) {
        copyUrl.searchParams.delete(key);
      }
    }
    return copyUrl.toString();
  }, [parsed, mode]);

  if (mode === 'query-builder' || mode === 'utm-builder') {

    return (
      <div className="space-y-4">
        {mode === 'utm-builder' && (
          <input
            type="text"
            value={baseUrl}
            onChange={(e) => setBaseUrl(e.target.value)}
            placeholder="Destination URL"
            className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)]"
          />
        )}
        <div className="space-y-2">
          {pairs.map((p, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <input
                type="text"
                value={p.k}
                onChange={(e) =>
                  setPairs((prev) => prev.map((row, i) => (i === idx ? { ...row, k: e.target.value } : row)))
                }
                placeholder="key"
                className="glass-recessed w-44 rounded-md px-3 py-2 font-mono text-xs"
              />
              <input
                type="text"
                value={p.v}
                onChange={(e) =>
                  setPairs((prev) => prev.map((row, i) => (i === idx ? { ...row, v: e.target.value } : row)))
                }
                placeholder="value"
                className="glass-recessed flex-1 rounded-md px-3 py-2 font-mono text-xs"
              />
              <button
                type="button"
                onClick={() => setPairs((prev) => prev.filter((_, i) => i !== idx))}
                className="glass-pill rounded-md p-2 text-[var(--text-muted)] hover:text-rose-500"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setPairs((prev) => [...prev, { k: '', v: '' }])}
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Parameter
          </button>
        </div>

        <div className="glass-recessed rounded-lg p-3.5 flex items-center justify-between gap-2">
          <span className="font-mono text-xs break-all text-[var(--text-primary)]">{builtUrl || '(empty)'}</span>
          <button
            type="button"
            onClick={() => void copy(builtUrl, 'built')}
            className="hw-primary shrink-0 rounded-md px-3 py-1.5 text-xs font-semibold"
          >
            {copiedKey === 'built' ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <input
        type="text"
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        placeholder="https://example.com/path?key=value"
        className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs text-[var(--text-primary)]"
      />
      {!parsed.ok ? (
        <div className="text-xs font-mono text-rose-500">Enter a valid absolute URL (including https://).</div>
      ) : mode === 'url-cleaner' || mode === 'utm-cleaner' ? (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Cleaned URL</span>
            <button type="button" onClick={() => void copy(cleanedUrl, 'cln')} className="hw-primary rounded px-3 py-1 text-xs font-semibold">
              {copiedKey === 'cln' ? 'Copied' : 'Copy Clean URL'}
            </button>
          </div>
          <div className="font-mono text-xs break-all text-[var(--text-primary)]">{cleanedUrl}</div>
        </div>
      ) : (
        <div className="space-y-3">
          {mode === 'parser' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {[
                { label: 'Protocol', v: parsed.u.protocol },
                { label: 'Host', v: parsed.u.host },
                { label: 'Pathname', v: parsed.u.pathname },
                { label: 'Search', v: parsed.u.search || '(none)' },
                { label: 'Hash', v: parsed.u.hash || '(none)' },
                { label: 'Origin', v: parsed.u.origin },
              ].map((item) => (
                <div key={item.label} className="glass-recessed rounded-lg p-3">
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{item.label}</div>
                  <div className="mt-0.5 font-mono text-xs break-all text-[var(--text-primary)]">{item.v}</div>
                </div>
              ))}
            </div>
          )}
          <div className="glass-recessed rounded-lg overflow-hidden">
            <div className="border-b border-[var(--border-plate)] px-3 py-2 font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Query Parameters ({Array.from(parsed.u.searchParams.entries()).length})
            </div>
            <div className="divide-y divide-[var(--hairline)] font-mono text-xs">
              {Array.from(parsed.u.searchParams.entries()).map(([k, v], i) => (
                <div key={i} className="flex gap-4 px-3 py-2">
                  <span className="w-40 shrink-0 font-semibold text-[var(--accent)] break-all">{k}</span>
                  <span className="break-all text-[var(--text-primary)]">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. HTTP CLIENT & REQUEST CODE GENERATORS ---------------- */
export const HttpClientTool: React.FC = () => {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'>('GET');
  const [url, setUrl] = useState('https://httpbin.org/get');
  const [headersJson, setHeadersJson] = useState('{\n  "Accept": "application/json"\n}');
  const [body, setBody] = useState('{\n  "hello": "jellykit"\n}');
  const [loading, setLoading] = useState(false);
  const [resp, setResp] = useState<{ status: number; timeMs: number; headers: string; body: string } | null>(null);
  const [err, setErr] = useState('');

  const sendRequest = async () => {
    setLoading(true);
    setErr('');
    setResp(null);
    const t0 = performance.now();
    try {
      const headers = JSON.parse(headersJson || '{}') as Record<string, string>;
      const res = await fetch(url, {
        method,
        headers,
        body: method === 'GET' || method === 'DELETE' ? undefined : body,
      });
      const text = await res.text();
      const hdrs = Array.from(res.headers.entries())
        .map(([k, v]) => `${k}: ${v}`)
        .join('\n');
      setResp({ status: res.status, timeMs: Math.round(performance.now() - t0), headers: hdrs, body: text });
    } catch (e) {
      setErr(
        `${e instanceof Error ? e.message : 'Request failed'} (Note: browser CORS rules apply to cross-origin APIs.)`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value as typeof method)}
          className="glass-pill rounded-md px-3 py-2 font-mono text-xs font-bold bg-transparent"
        >
          {(['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const).map((m) => (
            <option key={m} value={m} className="bg-white dark:bg-slate-900">{m}</option>
          ))}
        </select>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          className="glass-recessed flex-1 min-w-[220px] rounded-md px-3.5 py-2 font-mono text-xs"
        />
        <button
          type="button"
          onClick={() => void sendRequest()}
          disabled={loading}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          {loading ? 'Sending...' : 'Send'}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Headers (JSON)</span>
          <textarea rows={5} value={headersJson} onChange={(e) => setHeadersJson(e.target.value)} className="glass-recessed w-full rounded-lg p-3 font-mono text-xs" />
        </label>
        <label className="space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Body</span>
          <textarea rows={5} value={body} onChange={(e) => setBody(e.target.value)} className="glass-recessed w-full rounded-lg p-3 font-mono text-xs" />
        </label>
      </div>

      {err && <div className="rounded-lg bg-rose-500/15 px-3.5 py-2.5 font-mono text-xs text-rose-500">{err}</div>}

      {resp && (
        <div className="glass-recessed rounded-lg p-4 space-y-2">
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="font-bold text-[var(--led-green)]">HTTP {resp.status}</span>
            <span className="text-[var(--text-muted)]">{resp.timeMs} ms</span>
          </div>
          <pre className="max-h-72 overflow-auto font-mono text-xs whitespace-pre-wrap break-all text-[var(--text-primary)]">
            {resp.body}
          </pre>
        </div>
      )}
    </div>
  );
};

export const RequestCodeGenTool: React.FC<{
  mode: 'curl-converter' | 'curl' | 'fetch' | 'axios' | 'httpie';
}> = ({ mode }) => {
  const [curlInput, setCurlInput] = useState(
    `curl -X POST "https://api.example.com/v1/items" -H "Content-Type: application/json" -H "Authorization: Bearer tok_123" -d '{"name":"jellykit","local":true}'`
  );
  const [target, setTarget] = useState<'fetch' | 'axios' | 'python' | 'go' | 'php'>('fetch');
  const [method, setMethod] = useState('POST');
  const [url, setUrl] = useState('https://api.example.com/v1/items');
  const [headers, setHeaders] = useState('Content-Type: application/json\nAuthorization: Bearer tok_123');
  const [body, setBody] = useState('{"name":"jellykit"}');
  const { copiedKey, copy } = useCopyFlag();

  const parsedCurl = useMemo(() => {
    const mMatch = curlInput.match(/-X\s+([A-Z]+)/i);
    const urlMatch = curlInput.match(/https?:\/\/[^\s'"]+/);
    const hMatches = [...curlInput.matchAll(/(?:-H|--header)\s+['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const dMatch = curlInput.match(/(?:-d|--data|--data-raw)\s+'([^']+)'|(?:-d|--data|--data-raw)\s+"([^"]+)"/);
    return {
      method: (mMatch?.[1] ?? (dMatch ? 'POST' : 'GET')).toUpperCase(),
      url: urlMatch?.[0] ?? 'https://api.example.com',
      headers: hMatches.map((h) => {
        const idx = h.indexOf(':');
        return [h.slice(0, idx).trim(), h.slice(idx + 1).trim()] as const;
      }),
      body: dMatch?.[1] ?? dMatch?.[2] ?? '',
    };
  }, [curlInput]);

  const code = useMemo(() => {
    const req =
      mode === 'curl-converter'
        ? parsedCurl
        : {
            method,
            url,
            headers: headers
              .split('\n')
              .map((l) => l.trim())
              .filter(Boolean)
              .map((l) => {
                const i = l.indexOf(':');
                return [l.slice(0, i).trim(), l.slice(i + 1).trim()] as const;
              }),
            body: method === 'GET' ? '' : body,
          };

    const hdrObj = Object.fromEntries(req.headers);
    const kind = mode === 'curl-converter' ? target : mode;

    if (kind === 'curl') {
      const hFlags = req.headers.map(([k, v]) => `  -H "${k}: ${v}"`).join(' \\\n');
      const dFlag = req.body ? ` \\\n  -d '${req.body}'` : '';
      return `curl -X ${req.method} "${req.url}"${hFlags ? ' \\\n' + hFlags : ''}${dFlag}`;
    }
    if (kind === 'httpie') {
      const hdrArgs = req.headers.map(([k, v]) => `  "${k}:${v}"`).join(' \\\n');
      return `http ${req.method} "${req.url}"${hdrArgs ? ' \\\n' + hdrArgs : ''}${req.body ? ` \\\n  <<< '${req.body}'` : ''}`;
    }
    if (kind === 'fetch') {
      return `const res = await fetch(${JSON.stringify(req.url)}, {\n  method: ${JSON.stringify(req.method)},\n  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')}${req.body ? `,\n  body: ${JSON.stringify(req.body)}` : ''}\n});\nconst data = await res.json();`;
    }
    if (kind === 'axios') {
      return `import axios from 'axios';\n\nconst { data } = await axios({\n  method: ${JSON.stringify(req.method)},\n  url: ${JSON.stringify(req.url)},\n  headers: ${JSON.stringify(hdrObj, null, 2).replace(/\n/g, '\n  ')}${req.body ? `,\n  data: ${req.body}` : ''}\n});`;
    }
    if (kind === 'python') {
      return `import requests\n\nres = requests.request(\n    ${JSON.stringify(req.method)},\n    ${JSON.stringify(req.url)},\n    headers=${JSON.stringify(hdrObj, null, 4)}${req.body ? `,\n    data=${JSON.stringify(req.body)}` : ''}\n)\nprint(res.json())`;
    }
    if (kind === 'go') {
      return `req, _ := http.NewRequest(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}, ${req.body ? `strings.NewReader(${JSON.stringify(req.body)})` : 'nil'})\n${req.headers.map(([k, v]) => `req.Header.Set(${JSON.stringify(k)}, ${JSON.stringify(v)})`).join('\n')}\nresp, err := http.DefaultClient.Do(req)`;
    }
    return `<?php\n$ch = curl_init(${JSON.stringify(req.url)});\ncurl_setopt($ch, CURLOPT_CUSTOMREQUEST, ${JSON.stringify(req.method)});\ncurl_setopt($ch, CURLOPT_RETURNTRANSFER, true);\n${req.body ? `curl_setopt($ch, CURLOPT_POSTFIELDS, ${JSON.stringify(req.body)});\n` : ''}$res = curl_exec($ch);`;
  }, [mode, parsedCurl, target, method, url, headers, body]);

  return (
    <div className="space-y-4">
      {mode === 'curl-converter' ? (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(['fetch', 'axios', 'python', 'go', 'php'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTarget(t)}
                  className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold uppercase ${
                    target === t ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => void copy(code, 'cg')} className="glass-pill rounded-md px-3 py-1.5 text-xs font-semibold">
              {copiedKey === 'cg' ? 'Copied' : 'Copy Code'}
            </button>
          </div>
          <textarea rows={4} value={curlInput} onChange={(e) => setCurlInput(e.target.value)} className="glass-recessed w-full rounded-lg p-3 font-mono text-xs" />
        </>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <select value={method} onChange={(e) => setMethod(e.target.value)} className="glass-pill rounded-md px-3 py-2 font-mono text-xs font-bold bg-transparent">
              {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((m) => (
                <option key={m} value={m} className="bg-white dark:bg-slate-900">{m}</option>
              ))}
            </select>
            <input type="text" value={url} onChange={(e) => setUrl(e.target.value)} className="glass-recessed flex-1 rounded-md px-3 py-2 font-mono text-xs" />
            <button type="button" onClick={() => void copy(code, 'cg2')} className="hw-primary rounded-md px-3.5 py-2 text-xs font-semibold">
              {copiedKey === 'cg2' ? 'Copied' : 'Copy'}
            </button>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            <textarea rows={4} value={headers} onChange={(e) => setHeaders(e.target.value)} placeholder="Header: Value" className="glass-recessed rounded-lg p-3 font-mono text-xs" />
            <textarea rows={4} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Request body" className="glass-recessed rounded-lg p-3 font-mono text-xs" />
          </div>
        </div>
      )}
      <pre className="glass-recessed rounded-lg p-4 font-mono text-xs overflow-x-auto text-[var(--text-primary)]">{code}</pre>
    </div>
  );
};

/* ---------------- 3. HTTP & MIME REFERENCES ---------------- */
const HTTP_STATUS_DATA = [
  ['200', 'OK', 'Request succeeded.'],
  ['201', 'Created', 'Resource created successfully (typically POST).'],
  ['204', 'No Content', 'Succeeded with no response body.'],
  ['301', 'Moved Permanently', 'Permanent URL redirect (cacheable).'],
  ['302', 'Found', 'Temporary redirect.'],
  ['304', 'Not Modified', 'Client cached version is still valid.'],
  ['400', 'Bad Request', 'Malformed syntax or validation failure.'],
  ['401', 'Unauthorized', 'Missing or invalid authentication credentials.'],
  ['403', 'Forbidden', 'Authenticated but lacks permission.'],
  ['404', 'Not Found', 'Resource does not exist at this URI.'],
  ['409', 'Conflict', 'State conflict (e.g. duplicate key or edit clash).'],
  ['422', 'Unprocessable Content', 'Semantically invalid payload.'],
  ['429', 'Too Many Requests', 'Rate limit exceeded.'],
  ['500', 'Internal Server Error', 'Unhandled server failure.'],
  ['502', 'Bad Gateway', 'Invalid upstream response.'],
  ['503', 'Service Unavailable', 'Server overloaded or in maintenance.'],
  ['504', 'Gateway Timeout', 'Upstream did not respond in time.'],
];

const HTTP_HEADERS_DATA = [
  ['Accept', 'Request', 'Media types the client understands (e.g. application/json).'],
  ['Authorization', 'Request', 'Credentials such as Bearer <token> or Basic <b64>.'],
  ['Cache-Control', 'Both', 'Caching directives (no-store, max-age=3600, immutable).'],
  ['Content-Type', 'Both', 'MIME type and charset of the body payload.'],
  ['Content-Security-Policy', 'Response', 'Restricts allowed script, style, and frame sources.'],
  ['ETag', 'Response', 'Opaque version tag for conditional GET/If-None-Match.'],
  ['Location', 'Response', 'Target URL for 201 Created or 3xx redirects.'],
  ['Origin', 'Request', 'Scheme, host, and port initiating a CORS request.'],
  ['Access-Control-Allow-Origin', 'Response', 'Origins allowed to read a CORS response.'],
  ['Set-Cookie', 'Response', 'Stores a cookie on the browser with HttpOnly/Secure/SameSite.'],
  ['Strict-Transport-Security', 'Response', 'Enforces HTTPS connections (HSTS).'],
  ['User-Agent', 'Request', 'Client application, OS, and browser string.'],
];

const MIME_DATA = [
  ['.json', 'application/json'], ['.html', 'text/html'], ['.css', 'text/css'],
  ['.js / .mjs', 'text/javascript'], ['.ts', 'text/typescript'], ['.png', 'image/png'],
  ['.jpg / .jpeg', 'image/jpeg'], ['.webp', 'image/webp'], ['.avif', 'image/avif'],
  ['.svg', 'image/svg+xml'], ['.pdf', 'application/pdf'], ['.zip', 'application/zip'],
  ['.csv', 'text/csv'], ['.xml', 'application/xml'], ['.yaml / .yml', 'application/yaml'],
  ['.woff2', 'font/woff2'], ['.mp4', 'video/mp4'], ['.mp3', 'audio/mpeg'],
  ['.wasm', 'application/wasm'], ['.txt', 'text/plain'],
];

export const HttpReferenceTool: React.FC<{ mode: 'status' | 'headers' | 'mime' }> = ({ mode }) => {
  const [q, setQ] = useState('');
  const ql = q.toLowerCase();

  return (
    <div className="space-y-3">
      <input
        type="text"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder="Search..."
        className="glass-recessed w-full rounded-lg px-3.5 py-2 text-xs"
      />
      <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)] font-mono text-xs">
        {mode === 'status' &&
          HTTP_STATUS_DATA.filter((r) => r.some((c) => c.toLowerCase().includes(ql))).map(([code, name, desc]) => (
            <div key={code} className="flex flex-col sm:flex-row sm:items-center gap-2 px-3.5 py-2.5">
              <span className="w-14 font-bold text-[var(--accent)]">{code}</span>
              <span className="w-48 font-semibold text-[var(--text-primary)]">{name}</span>
              <span className="font-sans text-[var(--text-secondary)]">{desc}</span>
            </div>
          ))}
        {mode === 'headers' &&
          HTTP_HEADERS_DATA.filter((r) => r.some((c) => c.toLowerCase().includes(ql))).map(([hdr, side, desc]) => (
            <div key={hdr} className="flex flex-col sm:flex-row sm:items-center gap-2 px-3.5 py-2.5">
              <span className="w-56 font-bold text-[var(--accent)]">{hdr}</span>
              <span className="w-20 text-[10px] uppercase text-[var(--text-muted)]">{side}</span>
              <span className="font-sans text-[var(--text-secondary)]">{desc}</span>
            </div>
          ))}
        {mode === 'mime' &&
          MIME_DATA.filter((r) => r.some((c) => c.toLowerCase().includes(ql))).map(([ext, mime]) => (
            <div key={ext} className="flex items-center justify-between gap-2 px-3.5 py-2.5">
              <span className="font-bold text-[var(--accent)]">{ext}</span>
              <span className="text-[var(--text-primary)]">{mime}</span>
            </div>
          ))}
      </div>
    </div>
  );
};

/* ---------------- 4. USER-AGENT, BROWSER INFO & KEYBOARD ---------------- */
export const BrowserUaKeyboardTool: React.FC<{ mode: 'ua' | 'browser' | 'keyboard' }> = ({ mode }) => {
  const [ua, setUa] = useState(() => navigator.userAgent);
  const [lastKey, setLastKey] = useState<{ key: string; code: string; mods: string } | null>(null);

  useEffect(() => {
    if (mode !== 'keyboard') return;
    const onDown = (e: KeyboardEvent) => {
      e.preventDefault();
      const mods = [
        e.ctrlKey && 'Ctrl',
        e.metaKey && 'Meta',
        e.altKey && 'Alt',
        e.shiftKey && 'Shift',
      ]
        .filter(Boolean)
        .join(' + ');
      setLastKey({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, mods: mods || 'None' });
    };
    window.addEventListener('keydown', onDown);
    return () => window.removeEventListener('keydown', onDown);
  }, [mode]);

  if (mode === 'keyboard') {
    return (
      <div className="space-y-4">
        <div className="glass-recessed rounded-lg p-8 text-center space-y-2">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Press any key on your keyboard
          </div>
          <div className="font-mono text-3xl font-bold text-[var(--accent)]">
            {lastKey ? lastKey.key : 'Waiting...'}
          </div>
          {lastKey && (
            <div className="font-mono text-xs text-[var(--text-secondary)]">
              code: {lastKey.code} · modifiers: {lastKey.mods}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (mode === 'browser') {
    const rows = [
      ['Platform', navigator.platform || 'Unknown'],
      ['Language', navigator.language],
      ['CPU Cores', String(navigator.hardwareConcurrency || 'Unknown')],
      ['Viewport', `${window.innerWidth} × ${window.innerHeight}`],
      ['Screen', `${window.screen.width} × ${window.screen.height} (${window.devicePixelRatio}x DPR)`],
      ['Cookies Enabled', String(navigator.cookieEnabled)],
      ['Web Crypto', String(Boolean(window.crypto?.subtle))],
      ['Service Worker', String('serviceWorker' in navigator)],
    ];
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {rows.map(([k, v]) => (
          <div key={k} className="glass-recessed rounded-lg p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
            <div className="mt-1 font-mono text-xs font-semibold text-[var(--text-primary)]">{v}</div>
          </div>
        ))}
      </div>
    );
  }

  const parsedUa = useMemo(() => {
    const browser = /Edg\//.test(ua)
      ? 'Microsoft Edge'
      : /Chrome\//.test(ua)
        ? 'Chrome / Chromium'
        : /Firefox\//.test(ua)
          ? 'Mozilla Firefox'
          : /Safari\//.test(ua)
            ? 'Safari'
            : 'Other';
    const os = /Windows/.test(ua)
      ? 'Windows'
      : /Mac OS X/.test(ua)
        ? 'macOS'
        : /Android/.test(ua)
          ? 'Android'
          : /iPhone|iPad/.test(ua)
            ? 'iOS'
            : /Linux/.test(ua)
              ? 'Linux'
              : 'Unknown';
    const device = /Mobile|Android|iPhone/.test(ua) ? 'Mobile' : 'Desktop';
    const engine = /Gecko\//.test(ua) && /Firefox/.test(ua) ? 'Gecko' : /AppleWebKit/.test(ua) ? 'Blink / WebKit' : 'Unknown';
    return { browser, os, device, engine };
  }, [ua]);

  return (
    <div className="space-y-4">
      <textarea rows={3} value={ua} onChange={(e) => setUa(e.target.value)} className="glass-recessed w-full rounded-lg p-3 font-mono text-xs" />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {Object.entries(parsedUa).map(([k, v]) => (
          <div key={k} className="glass-recessed rounded-lg p-3.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
            <div className="mt-1 text-sm font-semibold text-[var(--text-primary)]">{v}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 5. GIT, SEMVER & GITHUB TOOLS ---------------- */
const GIT_COMMANDS = [
  ['git switch -c feat/my-branch', 'Create and switch to a new branch'],
  ['git commit --amend --no-edit', 'Add staged changes to the previous commit'],
  ['git reset --soft HEAD~1', 'Undo last commit while keeping changes staged'],
  ['git restore --staged <file>', 'Unstage a file without losing edits'],
  ['git stash push -u -m "wip"', 'Stash tracked + untracked files with a message'],
  ['git rebase -i HEAD~3', 'Squash, edit, or reorder the last 3 commits'],
  ['git reflog', 'Recover lost commits or branches from local history'],
  ['git cherry-pick <sha>', 'Apply a specific commit onto current branch'],
];

const GITIGNORE_TEMPLATES: Record<string, string> = {
  Node: 'node_modules/\ndist/\n.env\n.env.local\n*.log\n',
  Python: '__pycache__/\n*.py[cod]\n.venv/\nvenv/\n.pytest_cache/\n',
  Go: 'bin/\n*.exe\n*.test\ncoverage.out\n',
  Rust: 'target/\nCargo.lock\n',
  NextJS: '.next/\nout/\n.vercel/\n',
  macOS: '.DS_Store\n.AppleDouble\n',
  Windows: 'Thumbs.db\nDesktop.ini\n',
  VSCode: '.vscode/*\n!.vscode/extensions.json\n',
};

export const GitSuiteTool: React.FC<{
  mode: 'commands' | 'gitignore' | 'commit' | 'branch' | 'semver-calc' | 'semver-parse' | 'github-url';
}> = ({ mode }) => {
  const [q, setQ] = useState('');
  const [selectedIgnored, setSelectedIgnored] = useState<string[]>(['Node', 'macOS', 'Windows', 'VSCode']);
  const [commitType, setCommitType] = useState('feat');
  const [scope, setScope] = useState('developer');
  const [breaking, setBreaking] = useState(false);
  const [desc, setDesc] = useState('add 134 local developer tools');
  const [ticket, setTicket] = useState('JK-134');
  const [verA, setVerA] = useState('1.4.2-beta.1+build.9');
  const [verB, setVerB] = useState('1.5.0');
  const [ghUrl, setGhUrl] = useState('https://github.com/abhinavxj/jellykit/blob/main/src/App.tsx');
  const { copiedKey, copy } = useCopyFlag();

  if (mode === 'commands') {
    const list = GIT_COMMANDS.filter((r) => r.some((c) => c.toLowerCase().includes(q.toLowerCase())));
    return (
      <div className="space-y-3">
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search git command or undo recipe..." className="glass-recessed w-full rounded-lg px-3.5 py-2 text-xs" />
        <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)]">
          {list.map(([cmd, note]) => (
            <div key={cmd} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-3.5 py-2.5">
              <div>
                <div className="font-mono text-xs font-bold text-[var(--accent)]">{cmd}</div>
                <div className="text-xs text-[var(--text-secondary)]">{note}</div>
              </div>
              <button type="button" onClick={() => void copy(cmd, cmd)} className="glass-pill shrink-0 rounded px-2.5 py-1 text-[11px] font-semibold">
                {copiedKey === cmd ? 'Copied' : 'Copy'}
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'gitignore') {
    const out = selectedIgnored.map((k) => `# ${k}\n${GITIGNORE_TEMPLATES[k] ?? ''}`).join('\n');
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {Object.keys(GITIGNORE_TEMPLATES).map((k) => {
            const on = selectedIgnored.includes(k);
            return (
              <button
                key={k}
                type="button"
                onClick={() =>
                  setSelectedIgnored((prev) => (on ? prev.filter((x) => x !== k) : [...prev, k]))
                }
                className={`rounded-md px-3 py-1.5 text-xs font-semibold ${on ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'}`}
              >
                {k}
              </button>
            );
          })}
        </div>
        <pre className="glass-recessed rounded-lg p-4 font-mono text-xs whitespace-pre-wrap text-[var(--text-primary)]">{out}</pre>
      </div>
    );
  }

  if (mode === 'commit' || mode === 'branch') {
    const slug = desc.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const out =
      mode === 'commit'
        ? `${commitType}${scope ? `(${scope})` : ''}${breaking ? '!' : ''}: ${desc}`
        : `${commitType}/${ticket ? `${ticket.toLowerCase()}-` : ''}${slug}`;
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <select value={commitType} onChange={(e) => setCommitType(e.target.value)} className="glass-pill rounded-md px-3 py-2 font-mono text-xs bg-transparent">
            {['feat', 'fix', 'docs', 'refactor', 'chore', 'test', 'perf'].map((t) => (
              <option key={t} value={t} className="bg-white dark:bg-slate-900">{t}</option>
            ))}
          </select>
          {mode === 'commit' ? (
            <>
              <input type="text" value={scope} onChange={(e) => setScope(e.target.value)} placeholder="scope" className="glass-recessed rounded-md px-3 py-2 font-mono text-xs w-36" />
              <button type="button" onClick={() => setBreaking((v) => !v)} className={`rounded-md px-3 py-2 text-xs font-semibold ${breaking ? 'hw-primary' : 'glass-pill'}`}>
                Breaking !
              </button>
            </>
          ) : (
            <input type="text" value={ticket} onChange={(e) => setTicket(e.target.value)} placeholder="Ticket ID" className="glass-recessed rounded-md px-3 py-2 font-mono text-xs w-32" />
          )}
          <input type="text" value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Description" className="glass-recessed flex-1 min-w-[200px] rounded-md px-3 py-2 text-xs" />
        </div>
        <div className="glass-recessed rounded-lg p-4 flex items-center justify-between gap-2">
          <span className="font-mono text-sm font-bold text-[var(--text-primary)]">{out}</span>
          <button type="button" onClick={() => void copy(out, 'gitout')} className="hw-primary rounded px-3 py-1.5 text-xs font-semibold">
            {copiedKey === 'gitout' ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
    );
  }

  if (mode === 'github-url') {
    const m = ghUrl.trim().match(/github\.com\/([^/]+)\/([^/]+)(?:\/(?:blob|tree)\/([^/]+)\/(.*))?/);
    const owner = m?.[1] ?? '';
    const repo = (m?.[2] ?? '').replace(/\.git$/, '');
    const branch = m?.[3] ?? 'main';
    const filePath = m?.[4] ?? '';
    return (
      <div className="space-y-4">
        <input type="text" value={ghUrl} onChange={(e) => setGhUrl(e.target.value)} className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-xs" />
        {owner && repo ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['Owner / Repo', `${owner}/${repo}`],
              ['Branch / Ref', branch],
              ['Path', filePath || '(root)'],
              ['Clone HTTPS', `https://github.com/${owner}/${repo}.git`],
              ['Raw File URL', filePath ? `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${filePath}` : 'N/A'],
              ['Archive ZIP', `https://github.com/${owner}/${repo}/archive/refs/heads/${branch}.zip`],
            ].map(([k, v]) => (
              <div key={k} className="glass-recessed rounded-lg p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                <div className="mt-0.5 font-mono text-xs break-all text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rose-500">Enter a valid GitHub repository or file URL.</p>
        )}
      </div>
    );
  }

  // SemVer Parser & Calculator
  const parseSemver = (v: string) => {
    const m = v.trim().replace(/^v/, '').match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z-.]+))?(?:\+([0-9A-Za-z-.]+))?$/);
    if (!m) return null;
    return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]), pre: m[4] ?? '', build: m[5] ?? '' };
  };
  const a = parseSemver(verA);
  const b = parseSemver(verB);
  const cmp =
    a && b
      ? a.major !== b.major
        ? a.major - b.major
        : a.minor !== b.minor
          ? a.minor - b.minor
          : a.patch - b.patch
      : 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input type="text" value={verA} onChange={(e) => setVerA(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        {mode === 'semver-calc' && (
          <input type="text" value={verB} onChange={(e) => setVerB(e.target.value)} className="glass-recessed rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        )}
      </div>
      {a ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            ['Major', String(a.major)],
            ['Minor', String(a.minor)],
            ['Patch', String(a.patch)],
            ['Pre-release', a.pre || '—'],
            ['Build', a.build || '—'],
          ].map(([k, v]) => (
            <div key={k} className="glass-recessed rounded-lg p-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">{v}</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-xs font-mono text-rose-500">Invalid SemVer string</div>
      )}
      {mode === 'semver-calc' && a && b && (
        <div className="glass-recessed rounded-lg p-3.5 flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
          <span>
            Comparison: <strong>{verA}</strong> {cmp === 0 ? '===' : cmp > 0 ? '>' : '<'} <strong>{verB}</strong>
          </span>
          <div className="flex gap-2">
            <button type="button" onClick={() => setVerA(`${a.major + 1}.0.0`)} className="glass-pill rounded px-2.5 py-1">+Major</button>
            <button type="button" onClick={() => setVerA(`${a.major}.${a.minor + 1}.0`)} className="glass-pill rounded px-2.5 py-1">+Minor</button>
            <button type="button" onClick={() => setVerA(`${a.major}.${a.minor}.${a.patch + 1}`)} className="glass-pill rounded px-2.5 py-1">+Patch</button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. IPv4 / IPv6 / CHMOD TOOLS ---------------- */
function ipv4ToInt(ip: string): number {
  const parts = ip.trim().split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    throw new Error('Invalid IPv4 address');
  }
  return (((parts[0] << 24) | (parts[1] << 16) | (parts[2] << 8) | parts[3]) >>> 0);
}

function intToIpv4(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
}

function expandIpv6(addr: string): string {
  const [head, tail] = addr.trim().split('::');
  const headParts = head ? head.split(':').filter(Boolean) : [];
  const tailParts = tail !== undefined ? tail.split(':').filter(Boolean) : [];
  const missing = 8 - (headParts.length + tailParts.length);
  const full = [...headParts, ...Array(Math.max(0, missing)).fill('0'), ...tailParts];
  if (full.length !== 8) throw new Error('Invalid IPv6 address');
  return full.map((g) => g.padStart(4, '0').toLowerCase()).join(':');
}

function compressIpv6(expanded: string): string {
  const groups = expanded.split(':').map((g) => g.replace(/^0+/, '') || '0');
  let bestStart = -1;
  let bestLen = 0;
  for (let i = 0; i < groups.length; i++) {
    if (groups[i] !== '0') continue;
    let j = i;
    while (j < groups.length && groups[j] === '0') j++;
    if (j - i > bestLen) {
      bestLen = j - i;
      bestStart = i;
    }
  }
  if (bestLen < 2) return groups.join(':');
  const before = groups.slice(0, bestStart).join(':');
  const after = groups.slice(bestStart + bestLen).join(':');
  return `${before}::${after}`;
}

export const NetworkChmodTool: React.FC<{
  mode: 'subnet' | 'splitter' | 'range-to-cidr' | 'ipv6' | 'ip-convert' | 'chmod';
}> = ({ mode }) => {
  const [cidr, setCidr] = useState('192.168.10.0/24');
  const [splitPrefix, setSplitPrefix] = useState(26);
  const [startIp, setStartIp] = useState('10.0.0.0');
  const [endIp, setEndIp] = useState('10.0.1.255');
  const [ipv6, setIpv6] = useState('2001:db8:0:0:1::42');
  const [ipv4, setIpv4] = useState('192.168.1.1');
  const [perms, setPerms] = useState([true, true, true, true, false, true, true, false, true]); // 755

  if (mode === 'chmod') {
    const digit = (i: number) => (perms[i] ? 4 : 0) + (perms[i + 1] ? 2 : 0) + (perms[i + 2] ? 1 : 0);
    const octal = `${digit(0)}${digit(3)}${digit(6)}`;
    const sym = perms.map((on, i) => (on ? ['r', 'w', 'x'][i % 3] : '-')).join('');
    const umask = `${7 - digit(0)}${7 - digit(3)}${7 - digit(6)}`;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-3">
          {['Owner', 'Group', 'Public'].map((role, rIdx) => (
            <div key={role} className="glass-recessed rounded-lg p-3.5 space-y-2">
              <div className="font-mono text-xs font-bold text-[var(--text-primary)]">{role}</div>
              {['Read (4)', 'Write (2)', 'Execute (1)'].map((label, pIdx) => {
                const idx = rIdx * 3 + pIdx;
                return (
                  <label key={label} className="flex items-center gap-2 text-xs text-[var(--text-secondary)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={perms[idx]}
                      onChange={() => setPerms((prev) => prev.map((v, i) => (i === idx ? !v : v)))}
                    />
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            ['Octal', `chmod ${octal}`],
            ['Symbolic', `-${sym}`],
            ['Equivalent umask (777)', umask],
          ].map(([k, v]) => (
            <div key={k} className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
              <div className="mt-1 font-mono text-base font-bold text-[var(--accent)]">{v}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'ip-convert') {
    let out: { int: string; hex: string; bin: string; v6: string } | null = null;
    try {
      const n = ipv4ToInt(ipv4);
      const hex = n.toString(16).padStart(8, '0');
      out = {
        int: String(n),
        hex: `0x${hex.toUpperCase()}`,
        bin: [0, 1, 2, 3].map((i) => ((n >>> (24 - i * 8)) & 255).toString(2).padStart(8, '0')).join('.'),
        v6: `::ffff:${hex.slice(0, 4)}:${hex.slice(4)}`,
      };
    } catch {
      out = null;
    }
    return (
      <div className="space-y-4">
        <input type="text" value={ipv4} onChange={(e) => setIpv4(e.target.value)} className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        {out ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              ['32-bit Integer', out.int],
              ['Hexadecimal', out.hex],
              ['Binary', out.bin],
              ['IPv4-mapped IPv6', out.v6],
            ].map(([k, v]) => (
              <div key={k} className="glass-recessed rounded-lg p-3.5">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                <div className="mt-1 font-mono text-xs font-bold break-all text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-rose-500">Enter a valid IPv4 address.</p>
        )}
      </div>
    );
  }

  if (mode === 'ipv6') {
    let info: { expanded: string; compressed: string } | null = null;
    try {
      const expanded = expandIpv6(ipv6.split('/')[0]);
      info = { expanded, compressed: compressIpv6(expanded) };
    } catch {
      info = null;
    }
    return (
      <div className="space-y-4">
        <input type="text" value={ipv6} onChange={(e) => setIpv6(e.target.value)} className="glass-recessed w-full rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        {info ? (
          <div className="grid grid-cols-1 gap-3">
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Expanded</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">{info.expanded}</div>
            </div>
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Compressed</div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--accent)]">{info.compressed}</div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-rose-500">Invalid IPv6 address.</p>
        )}
      </div>
    );
  }

  if (mode === 'range-to-cidr') {
    let blocks: string[] = [];
    try {
      let start = ipv4ToInt(startIp);
      const end = ipv4ToInt(endIp);
      while (start <= end && blocks.length < 64) {
        let maxSize = 32;
        while (maxSize > 0) {
          const mask = maxSize === 32 ? 0xffffffff : (~((1 << (32 - (maxSize - 1))) - 1) >>> 0);
          if ((start & mask) !== start) break;
          maxSize--;
        }
        const remaining = end - start + 1;
        while (2 ** (32 - maxSize) > remaining) maxSize++;
        blocks.push(`${intToIpv4(start)}/${maxSize}`);
        start += 2 ** (32 - maxSize);
      }
    } catch {
      blocks = [];
    }
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input type="text" value={startIp} onChange={(e) => setStartIp(e.target.value)} placeholder="Start IP" className="glass-recessed rounded-lg px-3.5 py-2.5 font-mono text-xs" />
          <input type="text" value={endIp} onChange={(e) => setEndIp(e.target.value)} placeholder="End IP" className="glass-recessed rounded-lg px-3.5 py-2.5 font-mono text-xs" />
        </div>
        <div className="glass-recessed rounded-lg p-3.5 font-mono text-xs space-y-1">
          {blocks.length > 0 ? blocks.map((b) => <div key={b}>{b}</div>) : <span className="text-rose-500">Invalid range</span>}
        </div>
      </div>
    );
  }

  // Subnet Calculator & Splitter
  let netInfo: { net: string; bcast: string; mask: string; first: string; last: string; hosts: number; prefix: number; netInt: number } | null = null;
  try {
    const [ipStr, pStr] = cidr.trim().split('/');
    const prefix = Number(pStr);
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) throw new Error('bad prefix');
    const ipInt = ipv4ToInt(ipStr);
    const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
    const netInt = (ipInt & maskInt) >>> 0;
    const bcastInt = (netInt | (~maskInt >>> 0)) >>> 0;
    const total = 2 ** (32 - prefix);
    netInfo = {
      net: intToIpv4(netInt),
      bcast: intToIpv4(bcastInt),
      mask: intToIpv4(maskInt),
      first: prefix >= 31 ? intToIpv4(netInt) : intToIpv4((netInt + 1) >>> 0),
      last: prefix >= 31 ? intToIpv4(bcastInt) : intToIpv4((bcastInt - 1) >>> 0),
      hosts: prefix >= 31 ? total : Math.max(0, total - 2),
      prefix,
      netInt,
    };
  } catch {
    netInfo = null;
  }

  const splitSubnets =
    netInfo && mode === 'splitter' && splitPrefix >= netInfo.prefix && splitPrefix <= 32
      ? Array.from({ length: Math.min(64, 2 ** (splitPrefix - netInfo.prefix)) }, (_, i) => {
          const step = 2 ** (32 - splitPrefix);
          return `${intToIpv4((netInfo!.netInt + i * step) >>> 0)}/${splitPrefix}`;
        })
      : [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <input type="text" value={cidr} onChange={(e) => setCidr(e.target.value)} placeholder="192.168.1.0/24" className="glass-recessed flex-1 rounded-lg px-3.5 py-2.5 font-mono text-sm" />
        {mode === 'splitter' && (
          <label className="flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
            <span>New /prefix</span>
            <input type="number" min={1} max={32} value={splitPrefix} onChange={(e) => setSplitPrefix(Number(e.target.value))} className="glass-recessed w-16 rounded-md px-2 py-2 font-mono text-xs text-center" />
          </label>
        )}
      </div>
      {netInfo ? (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              ['Network', `${netInfo.net}/${netInfo.prefix}`],
              ['Broadcast', netInfo.bcast],
              ['Subnet Mask', netInfo.mask],
              ['First Usable', netInfo.first],
              ['Last Usable', netInfo.last],
              ['Usable Hosts', netInfo.hosts.toLocaleString()],
            ].map(([k, v]) => (
              <div key={k} className="glass-recessed rounded-lg p-3">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                <div className="mt-0.5 font-mono text-xs font-bold text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>
          {mode === 'splitter' && (
            <div className="glass-recessed rounded-lg p-3.5 max-h-60 overflow-y-auto font-mono text-xs space-y-1">
              {splitSubnets.map((s) => (
                <div key={s}>{s}</div>
              ))}
            </div>
          )}
        </>
      ) : (
        <p className="text-xs text-rose-500">Enter a valid IPv4 CIDR block (e.g. 192.168.1.0/24).</p>
      )}
    </div>
  );
};

/* ---------------- 7. CSS & DESIGN MATH TOOLS ---------------- */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function relLuminance([r, g, b]: [number, number, number]): number {
  const lin = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

export const CssDesignMathTool: React.FC<{
  mode: 'contrast' | 'clamp' | 'px-rem' | 'viewport' | 'grid' | 'golden';
}> = ({ mode }) => {
  const [fg, setFg] = useState('#181817');
  const [bg, setBg] = useState('#f3f2ee');
  const [minVal, setMinVal] = useState(16);
  const [maxVal, setMaxVal] = useState(32);
  const [minVw, setMinVw] = useState(375);
  const [maxVw, setMaxVw] = useState(1280);
  const [px, setPx] = useState(16);
  const [rootPx, setRootPx] = useState(16);
  const [vpW, setVpW] = useState(1440);
  const [vpH, setVpH] = useState(900);
  const [baseGrid, setBaseGrid] = useState(8);
  const [sizeVal, setSizeVal] = useState(42);
  const [goldenBase, setGoldenBase] = useState(16);

  if (mode === 'contrast') {
    const l1 = relLuminance(hexToRgb(fg));
    const l2 = relLuminance(hexToRgb(bg));
    const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="glass-recessed rounded-lg p-3 flex items-center justify-between">
            <span className="text-xs font-semibold">Foreground</span>
            <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
          </label>
          <label className="glass-recessed rounded-lg p-3 flex items-center justify-between">
            <span className="text-xs font-semibold">Background</span>
            <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
          </label>
        </div>
        <div className="rounded-lg p-6 border border-[var(--border-plate)]" style={{ backgroundColor: bg, color: fg }}>
          <div className="text-2xl font-bold">{ratio.toFixed(2)} : 1 Contrast Ratio</div>
          <p className="mt-1 text-sm">Sample body text preview for WCAG AA (4.5:1) &amp; AAA (7:1) readability.</p>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
          {[
            ['AA Normal (4.5)', ratio >= 4.5],
            ['AAA Normal (7.0)', ratio >= 7],
            ['AA Large (3.0)', ratio >= 3],
            ['AAA Large (4.5)', ratio >= 4.5],
          ].map(([lbl, pass]) => (
            <div key={String(lbl)} className="glass-recessed rounded-lg p-3 flex items-center justify-between">
              <span>{lbl}</span>
              <span className={pass ? 'text-[var(--led-green)] font-bold' : 'text-rose-500 font-bold'}>
                {pass ? 'PASS' : 'FAIL'}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'clamp') {
    const slope = (maxVal - minVal) / Math.max(1, maxVw - minVw);
    const yAxis = minVal - slope * minVw;
    const css = `clamp(${(minVal / 16).toFixed(4)}rem, ${(yAxis / 16).toFixed(4)}rem + ${(slope * 100).toFixed(4)}vw, ${(maxVal / 16).toFixed(4)}rem)`;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { lbl: 'Min px', v: minVal, setter: setMinVal },
            { lbl: 'Max px', v: maxVal, setter: setMaxVal },
            { lbl: 'Min viewport', v: minVw, setter: setMinVw },
            { lbl: 'Max viewport', v: maxVw, setter: setMaxVw },
          ].map((item) => (
            <label key={item.lbl} className="space-y-1 text-xs">
              <span className="text-[var(--text-muted)]">{item.lbl}</span>
              <input
                type="number"
                value={item.v}
                onChange={(e) => item.setter(Number(e.target.value))}
                className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs"
              />
            </label>
          ))}
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono text-sm font-bold text-[var(--accent)] break-all">
          font-size: {css};
        </div>
      </div>
    );
  }

  if (mode === 'px-rem') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label className="space-y-1 text-xs">
            <span>Pixels (px)</span>
            <input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="glass-recessed w-full rounded-lg px-3 py-2 font-mono text-sm" />
          </label>
          <label className="space-y-1 text-xs">
            <span>Root font-size (px)</span>
            <input type="number" value={rootPx} onChange={(e) => setRootPx(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded-lg px-3 py-2 font-mono text-sm" />
          </label>
        </div>
        <div className="glass-recessed rounded-lg p-4 font-mono text-sm font-bold text-[var(--text-primary)]">
          {px}px = {(px / rootPx).toFixed(4).replace(/\.?0+$/, '')}rem / em
        </div>
      </div>
    );
  }

  if (mode === 'viewport') {
    const vmin = Math.min(vpW, vpH);
    const vmax = Math.max(vpW, vpH);
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2.5">
          <label className="space-y-1 text-xs"><span>Pixels</span><input type="number" value={px} onChange={(e) => setPx(Number(e.target.value))} className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs" /></label>
          <label className="space-y-1 text-xs"><span>Viewport W</span><input type="number" value={vpW} onChange={(e) => setVpW(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs" /></label>
          <label className="space-y-1 text-xs"><span>Viewport H</span><input type="number" value={vpH} onChange={(e) => setVpH(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs" /></label>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
          {[
            ['vw', `${((px / vpW) * 100).toFixed(3)}vw`],
            ['vh', `${((px / vpH) * 100).toFixed(3)}vh`],
            ['vmin', `${((px / vmin) * 100).toFixed(3)}vmin`],
            ['vmax', `${((px / vmax) * 100).toFixed(3)}vmax`],
          ].map(([k, v]) => (
            <div key={k} className="glass-recessed rounded-lg p-3">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
              <div className="mt-1 font-bold text-[var(--accent)]">{v}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (mode === 'grid') {
    const down = Math.floor(sizeVal / baseGrid) * baseGrid;
    const up = Math.ceil(sizeVal / baseGrid) * baseGrid;
    const nearest = Math.round(sizeVal / baseGrid) * baseGrid;
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-xs"><span>Input size (px)</span><input type="number" value={sizeVal} onChange={(e) => setSizeVal(Number(e.target.value))} className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs" /></label>
          <label className="space-y-1 text-xs"><span>Grid step (px)</span><input type="number" value={baseGrid} onChange={(e) => setBaseGrid(Math.max(1, Number(e.target.value)))} className="glass-recessed w-full rounded-md px-3 py-2 font-mono text-xs" /></label>
        </div>
        <div className="grid grid-cols-3 gap-3 font-mono text-xs">
          {[['Snap Nearest', `${nearest}px`], ['Snap Down', `${down}px`], ['Snap Up', `${up}px`]].map(([k, v]) => (
            <div key={k} className="glass-recessed rounded-lg p-3.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
              <div className="mt-1 text-base font-bold text-[var(--accent)]">{v}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Golden Ratio
  const phi = 1.61803398875;
  const scale = [-1, 0, 1, 2, 3, 4].map((step) => ({
    step,
    px: (goldenBase * phi ** step).toFixed(2),
  }));
  return (
    <div className="space-y-4">
      <label className="block space-y-1 text-xs">
        <span>Base size (px)</span>
        <input type="number" value={goldenBase} onChange={(e) => setGoldenBase(Math.max(1, Number(e.target.value)))} className="glass-recessed w-44 rounded-md px-3 py-2 font-mono text-sm" />
      </label>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 font-mono text-xs">
        {scale.map((s) => (
          <div key={s.step} className="glass-recessed rounded-lg p-3">
            <div className="text-[10px] text-[var(--text-muted)]">φ^{s.step}</div>
            <div className="mt-1 text-sm font-bold text-[var(--text-primary)]">{s.px}px</div>
          </div>
        ))}
      </div>
    </div>
  );
};
