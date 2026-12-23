import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Download, Copy, Check } from 'lucide-react';
import { canvasToBlob, downloadBlob } from './toolUtils';
import { pluralize } from '../utils/format';
import type { DroppedPayload } from '../types/jellykit';

export type CsvTab = 'explore' | 'analyze' | 'clean' | 'columns' | 'validate' | 'convert';

function parseDelimited(raw: string, delimiter: string): string[][] {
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
    } else if (ch === delimiter) {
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

function serializeCsv(rows: string[][], delimiter = ','): string {
  return rows
    .map((r) =>
      r
        .map((c) => {
          const needsQuote = c.includes(delimiter) || c.includes('"') || c.includes('\n');
          return needsQuote ? `"${c.replace(/"/g, '""')}"` : c;
        })
        .join(delimiter)
    )
    .join('\n');
}

const SAMPLE_CSV = `id,name,department,salary,score,active
1,Ada Lovelace,Engineering,142000,98,true
2,Alan Turing,Research,155000,99,true
3,Grace Hopper,Engineering,148000,97,true
4,Katherine Johnson,Analytics,139000,96,true
5,Alan Turing,Research,155000,99,true
6,Margaret Hamilton,Engineering,,95,false
7,Tim Berners-Lee,Web,134000,94,true`;

export const CsvWorkbenchTool: React.FC<{
  defaultTab?: CsvTab;
  defaultInputDelimiter?: string;
  defaultOutputDelimiter?: string;
  defaultConvertFormat?: 'json' | 'sql' | 'tsv' | 'csv';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({
  defaultTab = 'explore',
  defaultInputDelimiter = ',',
  defaultOutputDelimiter = ',',
  defaultConvertFormat = 'json',
  initialPayload,
  onRecordFile,
}) => {
  const [rawText, setRawText] = useState(
    defaultInputDelimiter === '\t'
      ? SAMPLE_CSV.replace(/,/g, '\t')
      : SAMPLE_CSV
  );
  const [delimiter, setDelimiter] = useState(defaultInputDelimiter);
  const [outDelimiter, setOutDelimiter] = useState(defaultOutputDelimiter);
  const [convertFmt, setConvertFmt] = useState<'json' | 'sql' | 'tsv' | 'csv'>(defaultConvertFormat);
  const [tab, setTab] = useState<CsvTab>(defaultTab);
  const [search, setSearch] = useState('');
  const [sortCol, setSortCol] = useState<number | null>(null);
  const [sortAsc, setSortAsc] = useState(true);
  const [splitCol, setSplitCol] = useState(1);
  const [splitSep, setSplitSep] = useState(' ');
  const [mergeColA, setMergeColA] = useState(1);
  const [mergeColB, setMergeColB] = useState(2);
  const [mergeSep, setMergeSep] = useState(' — ');
  const [sqlTable, setSqlTable] = useState('records');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setTab(defaultTab);
    setDelimiter(defaultInputDelimiter);
    setOutDelimiter(defaultOutputDelimiter);
    setConvertFmt(defaultConvertFormat);
  }, [defaultTab, defaultInputDelimiter, defaultOutputDelimiter, defaultConvertFormat]);

  useEffect(() => {
    if (initialPayload?.text) {
      setRawText(initialPayload.text);
    } else if (initialPayload?.file) {
      onRecordFile(initialPayload.file);
      void initialPayload.file.text().then(setRawText);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.text]);

  const rows = useMemo(() => parseDelimited(rawText, delimiter), [rawText, delimiter]);
  const headers = rows[0] ?? [];
  const body = rows.slice(1);

  const filteredSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = body.filter((r) => !q || r.some((c) => c.toLowerCase().includes(q)));
    if (sortCol !== null) {
      list = [...list].sort((a, b) => {
        const av = a[sortCol] ?? '';
        const bv = b[sortCol] ?? '';
        const an = Number(av);
        const bn = Number(bv);
        if (av !== '' && bv !== '' && !Number.isNaN(an) && !Number.isNaN(bn)) {
          return sortAsc ? an - bn : bn - an;
        }
        return sortAsc ? av.localeCompare(bv) : bv.localeCompare(av);
      });
    }
    return list;
  }, [body, search, sortCol, sortAsc]);

  const analysis = useMemo(() => {
    return headers.map((h, ci) => {
      const vals = body.map((r) => (r[ci] ?? '').trim());
      const nonEmpty = vals.filter((v) => v !== '');
      const missing = vals.length - nonEmpty.length;
      const nums = nonEmpty.map(Number).filter((n) => !Number.isNaN(n));
      const isNum = nonEmpty.length > 0 && nums.length === nonEmpty.length;
      const isBool =
        nonEmpty.length > 0 &&
        nonEmpty.every((v) => v.toLowerCase() === 'true' || v.toLowerCase() === 'false');
      const inferredType = isNum ? 'Number' : isBool ? 'Boolean' : 'String';
      const unique = new Set(nonEmpty).size;
      const mean = isNum
        ? (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)
        : '—';
      const min = isNum ? Math.min(...nums) : '—';
      const max = isNum ? Math.max(...nums) : '—';
      return { name: h || `col_${ci + 1}`, inferredType, missing, unique, mean, min, max };
    });
  }, [headers, body]);

  const validation = useMemo(() => {
    const expected = headers.length;
    const ragged = body
      .map((r, i) => ({ row: i + 2, cols: r.length }))
      .filter((x) => x.cols !== expected);
    const seen = new Set<string>();
    const dupHeaders: string[] = [];
    headers.forEach((h) => {
      if (seen.has(h)) dupHeaders.push(h);
      seen.add(h);
    });
    const seenRows = new Set<string>();
    let dupRowCount = 0;
    body.forEach((r) => {
      const key = JSON.stringify(r);
      if (seenRows.has(key)) dupRowCount++;
      seenRows.add(key);
    });
    return { ragged, dupHeaders, dupRowCount };
  }, [headers, body]);

  const convertedOutput = useMemo(() => {
    if (convertFmt === 'json') {
      const objs = filteredSorted.map((r) =>
        Object.fromEntries(headers.map((h, i) => [h || `col_${i + 1}`, r[i] ?? '']))
      );
      return JSON.stringify(objs, null, 2);
    }
    if (convertFmt === 'tsv') {
      return serializeCsv([headers, ...filteredSorted], '\t');
    }
    if (convertFmt === 'csv') {
      return serializeCsv([headers, ...filteredSorted], outDelimiter);
    }
    // SQL CREATE + INSERT
    const cols = headers.map((h, i) => (h || `col_${i + 1}`).replace(/[^a-zA-Z0-9_]/g, '_'));
    const create = `CREATE TABLE ${sqlTable} (\n  ${cols.map((c) => `${c} TEXT`).join(',\n  ')}\n);\n\n`;
    const inserts = filteredSorted
      .map((r) => {
        const vals = cols.map((_, i) => `'${(r[i] ?? '').replace(/'/g, "''")}'`).join(', ');
        return `INSERT INTO ${sqlTable} (${cols.join(', ')}) VALUES (${vals});`;
      })
      .join('\n');
    return create + inserts;
  }, [convertFmt, filteredSorted, headers, outDelimiter, sqlTable]);

  const dedupeRows = () => {
    const seen = new Set<string>();
    const out = [headers];
    for (const r of body) {
      const k = JSON.stringify(r);
      if (!seen.has(k)) {
        seen.add(k);
        out.push(r);
      }
    }
    setRawText(serializeCsv(out, delimiter));
  };

  const trimAndNormalize = () => {
    const cleaned = rows.map((r) => r.map((c) => c.trim()));
    setRawText(serializeCsv(cleaned, delimiter));
  };

  const splitSelectedColumn = () => {
    if (splitCol < 0 || splitCol >= headers.length) return;
    const hName = headers[splitCol] || 'col';
    const nextRows = rows.map((r, ri) => {
      const val = r[splitCol] ?? '';
      const parts = ri === 0 ? [`${hName}_1`, `${hName}_2`] : val.split(splitSep);
      const a = parts[0] ?? '';
      const b = parts.slice(1).join(splitSep);
      return [...r.slice(0, splitCol), a, b, ...r.slice(splitCol + 1)];
    });
    setRawText(serializeCsv(nextRows, delimiter));
  };

  const mergeSelectedColumns = () => {
    const nextRows = rows.map((r, ri) => {
      const val =
        ri === 0
          ? `${r[mergeColA] ?? 'colA'}_${r[mergeColB] ?? 'colB'}`
          : `${r[mergeColA] ?? ''}${mergeSep}${r[mergeColB] ?? ''}`;
      return [...r, val];
    });
    setRawText(serializeCsv(nextRows, delimiter));
  };

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'explore', label: 'Explore' },
              { id: 'analyze', label: 'Analyze' },
              { id: 'clean', label: 'Clean & Dedupe' },
              { id: 'columns', label: 'Columns' },
              { id: 'validate', label: 'Validate' },
              { id: 'convert', label: 'Convert / SQL' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded px-3 py-1.5 text-xs font-medium ${
                tab === t.id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <label className="glass-pill cursor-pointer rounded px-3 py-1.5 text-xs font-medium">
            Load CSV/TSV
            <input
              type="file"
              accept=".csv,.tsv,.txt,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) {
                  onRecordFile(f);
                  if (f.name.toLowerCase().endsWith('.tsv')) setDelimiter('\t');
                  void f.text().then(setRawText);
                }
              }}
            />
          </label>
          <select
            value={delimiter}
            onChange={(e) => setDelimiter(e.target.value)}
            className="glass-pill rounded px-2.5 py-1.5 font-mono text-xs bg-transparent"
          >
            <option value="," className="bg-[var(--surface-plate)]">Comma (,)</option>
            <option value={'\t'} className="bg-[var(--surface-plate)]">Tab (\t)</option>
            <option value=";" className="bg-[var(--surface-plate)]">Semicolon (;)</option>
            <option value="|" className="bg-[var(--surface-plate)]">Pipe (|)</option>
          </select>
        </div>
      </div>

      {tab === 'explore' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter rows..."
              className="glass-pill rounded px-3 py-1.5 text-xs bg-transparent"
            />
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              {pluralize(filteredSorted.length, 'ROW', 'ROWS')} · {pluralize(headers.length, 'COL', 'COLS')} (Click headers to sort)
            </span>
          </div>

          <div className="glass-recessed rounded-md overflow-x-auto max-h-80">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-plate)]">
                  {headers.map((h, i) => (
                    <th
                      key={i}
                      onClick={() => {
                        if (sortCol === i) setSortAsc((a) => !a);
                        else {
                          setSortCol(i);
                          setSortAsc(true);
                        }
                      }}
                      className="px-3.5 py-2.5 font-semibold cursor-pointer hover:text-[var(--accent)]"
                    >
                      {h || `col_${i + 1}`} {sortCol === i ? (sortAsc ? '↑' : '↓') : ''}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--hairline)]">
                {filteredSorted.slice(0, 100).map((r, ri) => (
                  <tr key={ri}>
                    {headers.map((_, ci) => (
                      <td key={ci} className="px-3.5 py-2 text-[var(--text-secondary)]">
                        {r[ci] ?? ''}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'analyze' && (
        <div className="glass-recessed rounded-md overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-plate)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <th className="px-3.5 py-2.5">Column</th>
                <th className="px-3.5 py-2.5">Type</th>
                <th className="px-3.5 py-2.5">Missing</th>
                <th className="px-3.5 py-2.5">Unique</th>
                <th className="px-3.5 py-2.5">Min / Max</th>
                <th className="px-3.5 py-2.5">Mean</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] font-mono text-[11px]">
              {analysis.map((col) => (
                <tr key={col.name}>
                  <td className="px-3.5 py-2 font-semibold">{col.name}</td>
                  <td className="px-3.5 py-2">{col.inferredType}</td>
                  <td className="px-3.5 py-2 text-[var(--accent)]">{col.missing}</td>
                  <td className="px-3.5 py-2">{col.unique}</td>
                  <td className="px-3.5 py-2">
                    {col.min} / {col.max}
                  </td>
                  <td className="px-3.5 py-2">{col.mean}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'clean' && (
        <div className="glass-recessed rounded-md p-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={trimAndNormalize}
            className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium"
          >
            Trim Cells &amp; Normalize Quoting
          </button>
          <button
            type="button"
            onClick={dedupeRows}
            className="hw-primary rounded-md px-3.5 py-2 text-xs font-semibold"
          >
            Remove Duplicate Rows ({validation.dupRowCount} found)
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                new Blob([serializeCsv(rows, delimiter)], { type: 'text/csv' }),
                'cleaned.csv'
              )
            }
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            Download Cleaned CSV
          </button>
        </div>
      )}

      {tab === 'columns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-recessed rounded-md p-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Split Column by Delimiter
            </div>
            <div className="flex gap-2">
              <select
                value={splitCol}
                onChange={(e) => setSplitCol(Number(e.target.value))}
                className="glass-pill flex-1 rounded px-2.5 py-1.5 text-xs bg-transparent"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i} className="bg-[var(--surface-plate)]">
                    {h || `col_${i + 1}`}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={splitSep}
                onChange={(e) => setSplitSep(e.target.value)}
                className="glass-pill w-16 rounded px-2 py-1.5 text-center text-xs bg-transparent"
              />
              <button
                type="button"
                onClick={splitSelectedColumn}
                className="hw-primary rounded px-3 py-1.5 text-xs font-semibold"
              >
                Split
              </button>
            </div>
          </div>

          <div className="glass-recessed rounded-md p-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Merge Two Columns
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                value={mergeColA}
                onChange={(e) => setMergeColA(Number(e.target.value))}
                className="glass-pill rounded px-2 py-1.5 text-xs bg-transparent"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i} className="bg-[var(--surface-plate)]">
                    {h || `col_${i + 1}`}
                  </option>
                ))}
              </select>
              <select
                value={mergeColB}
                onChange={(e) => setMergeColB(Number(e.target.value))}
                className="glass-pill rounded px-2 py-1.5 text-xs bg-transparent"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i} className="bg-[var(--surface-plate)]">
                    {h || `col_${i + 1}`}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={mergeSep}
                onChange={(e) => setMergeSep(e.target.value)}
                className="glass-pill w-16 rounded px-2 py-1.5 text-xs bg-transparent"
              />
              <button
                type="button"
                onClick={mergeSelectedColumns}
                className="hw-primary rounded px-3 py-1.5 text-xs font-semibold"
              >
                Merge
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === 'validate' && (
        <div className="glass-recessed rounded-md p-4 space-y-2 font-mono text-xs">
          <div>Headers: {headers.length} columns</div>
          <div>Duplicate Headers: {validation.dupHeaders.length === 0 ? 'None ✓' : validation.dupHeaders.join(', ')}</div>
          <div>
            Ragged Rows:{' '}
            {validation.ragged.length === 0
              ? 'None ✓'
              : validation.ragged.map((r) => `Row ${r.row} (${r.cols} cols)`).join(', ')}
          </div>
          <div>Exact Duplicate Rows: {validation.dupRowCount}</div>
        </div>
      )}

      {tab === 'convert' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {(['json', 'sql', 'tsv', 'csv'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setConvertFmt(fmt)}
                  className={`rounded px-3 py-1.5 font-mono text-[11px] uppercase ${
                    convertFmt === fmt ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
              {convertFmt === 'csv' && (
                <select
                  value={outDelimiter}
                  onChange={(e) => setOutDelimiter(e.target.value)}
                  className="glass-pill rounded px-2.5 py-1.5 text-xs bg-transparent"
                >
                  <option value="," className="bg-[var(--surface-plate)]">Comma (,)</option>
                  <option value=";" className="bg-[var(--surface-plate)]">Semicolon (;)</option>
                  <option value="|" className="bg-[var(--surface-plate)]">Pipe (|)</option>
                  <option value={'\t'} className="bg-[var(--surface-plate)]">Tab</option>
                </select>
              )}
              {convertFmt === 'sql' && (
                <input
                  type="text"
                  value={sqlTable}
                  onChange={(e) => setSqlTable(e.target.value)}
                  placeholder="Table name"
                  className="glass-pill w-32 rounded px-2.5 py-1.5 text-xs bg-transparent"
                />
              )}
            </div>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(convertedOutput);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="glass-pill inline-flex items-center gap-1 rounded px-3 py-1.5 text-xs font-medium"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-[var(--led-green)]" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy Output'}
            </button>
          </div>
          <textarea
            readOnly
            rows={9}
            value={convertedOutput}
            className="glass-recessed w-full rounded-md p-3 font-mono text-xs focus:outline-none"
          />
        </div>
      )}

      <textarea
        value={rawText}
        onChange={(e) => setRawText(e.target.value)}
        rows={5}
        spellCheck={false}
        className="glass-recessed w-full rounded-md p-3 font-mono text-xs focus:outline-none"
      />
    </div>
  );
};

/* ---------------- 2. CSV CHARTS (BAR, LINE, PIE, SCATTER, HISTOGRAM) ---------------- */
export const CsvChartTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [csv, setCsv] = useState(
    'Month,Revenue,Expenses\nJan,12400,8200\nFeb,15100,8900\nMar,18900,9400\nApr,17200,9100\nMay,22600,10500\nJun,25400,11200'
  );
  const [chartType, setChartType] = useState<'bar' | 'line' | 'pie' | 'scatter'>('bar');
  const [xCol, setXCol] = useState(0);
  const [yCol, setYCol] = useState(1);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (initialPayload?.text) setCsv(initialPayload.text);
    else if (initialPayload?.file) {
      onRecordFile(initialPayload.file);
      void initialPayload.file.text().then(setCsv);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.text]);

  const rows = useMemo(() => parseDelimited(csv, ','), [csv]);
  const headers = rows[0] ?? [];
  const data = rows.slice(1);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || data.length === 0) return;
    c.width = 780;
    c.height = 400;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#f3f2ee';
    ctx.fillRect(0, 0, c.width, c.height);

    const values = data.map((r) => Number(r[yCol] ?? 0) || 0);
    const labels = data.map((r) => r[xCol] ?? '');
    const maxVal = Math.max(1, ...values);
    const padL = 64;
    const padB = 48;
    const padT = 32;
    const padR = 32;
    const plotW = c.width - padL - padR;
    const plotH = c.height - padT - padB;

    if (chartType === 'pie') {
      const total = Math.max(1, values.reduce((a, b) => a + Math.max(0, b), 0));
      const palette = ['#eb5219', '#181817', '#248a4f', '#52504b', '#8d8980', '#d84712'];
      let ang = -Math.PI / 2;
      values.forEach((v, i) => {
        const slice = (Math.max(0, v) / total) * Math.PI * 2;
        ctx.fillStyle = palette[i % palette.length];
        ctx.beginPath();
        ctx.moveTo(240, 200);
        ctx.arc(240, 200, 140, ang, ang + slice);
        ctx.closePath();
        ctx.fill();
        ang += slice;

        ctx.fillRect(440, 60 + i * 26, 12, 12);
        ctx.fillStyle = '#181817';
        ctx.font = '12px monospace';
        ctx.fillText(`${labels[i]} (${v})`, 462, 70 + i * 26);
      });
      return;
    }

    // Axes
    ctx.strokeStyle = '#aba79c';
    ctx.beginPath();
    ctx.moveTo(padL, padT);
    ctx.lineTo(padL, padT + plotH);
    ctx.lineTo(padL + plotW, padT + plotH);
    ctx.stroke();

    ctx.fillStyle = '#52504b';
    ctx.font = '11px monospace';
    for (let t = 0; t <= 4; t++) {
      const y = padT + plotH - (t / 4) * plotH;
      const val = Math.round((t / 4) * maxVal);
      ctx.fillText(String(val), 8, y + 4);
    }

    const step = plotW / Math.max(1, values.length);
    if (chartType === 'bar') {
      values.forEach((v, i) => {
        const bh = (v / maxVal) * plotH;
        const x = padL + i * step + step * 0.18;
        const bw = Math.max(8, step * 0.64);
        ctx.fillStyle = '#eb5219';
        ctx.fillRect(x, padT + plotH - bh, bw, bh);
        ctx.fillStyle = '#181817';
        ctx.fillText(String(labels[i]).slice(0, 8), x, padT + plotH + 18);
      });
    } else {
      ctx.strokeStyle = '#eb5219';
      ctx.lineWidth = 2.5;
      if (chartType === 'line') ctx.beginPath();
      values.forEach((v, i) => {
        const px = padL + i * step + step / 2;
        const py = padT + plotH - (v / maxVal) * plotH;
        if (chartType === 'line') {
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        } else {
          ctx.fillStyle = '#eb5219';
          ctx.beginPath();
          ctx.arc(px, py, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#181817';
        ctx.fillText(String(labels[i]).slice(0, 8), px - 12, padT + plotH + 18);
      });
      if (chartType === 'line') ctx.stroke();
    }
  }, [data, chartType, xCol, yCol]);

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-2">
          {(['bar', 'line', 'pie', 'scatter'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setChartType(t)}
              className={`rounded px-3 py-1.5 font-mono text-[11px] uppercase ${
                chartType === t ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
          <select
            value={xCol}
            onChange={(e) => setXCol(Number(e.target.value))}
            className="glass-pill rounded px-2.5 py-1.5 text-xs bg-transparent"
          >
            {headers.map((h, i) => (
              <option key={i} value={i} className="bg-[var(--surface-plate)]">
                X: {h}
              </option>
            ))}
          </select>
          <select
            value={yCol}
            onChange={(e) => setYCol(Number(e.target.value))}
            className="glass-pill rounded px-2.5 py-1.5 text-xs bg-transparent"
          >
            {headers.map((h, i) => (
              <option key={i} value={i} className="bg-[var(--surface-plate)]">
                Y: {h}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), 'csv-chart.png');
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export PNG
        </button>
      </div>

      <div className="glass-recessed rounded-md p-4 flex justify-center">
        <canvas ref={canvasRef} className="max-w-full h-auto rounded border border-[var(--border-plate)]" />
      </div>

      <textarea
        value={csv}
        onChange={(e) => setCsv(e.target.value)}
        rows={5}
        className="glass-recessed w-full rounded-md p-3 font-mono text-xs focus:outline-none"
      />
    </div>
  );
};

/* ---------------- 3. STATISTICS, STD DEV & PERCENTILE CALCULATOR ---------------- */
function calcPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (idx - lo);
}

export const StatsCalculatorTool: React.FC = () => {
  const [input, setInput] = useState('12, 15, 18, 22, 22, 25, 28, 31, 35, 42, 78');
  const [pct, setPct] = useState(90);

  const stats = useMemo(() => {
    const nums = input
      .split(/[\s,;]+/)
      .map(Number)
      .filter((n) => !Number.isNaN(n));
    if (nums.length === 0) return null;
    const sorted = [...nums].sort((a, b) => a - b);
    const n = nums.length;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / n;
    const median = calcPercentile(sorted, 50);

    const freq = new Map<number, number>();
    nums.forEach((x) => freq.set(x, (freq.get(x) ?? 0) + 1));
    const maxF = Math.max(...freq.values());
    const modes = maxF > 1 ? Array.from(freq.entries()).filter(([, c]) => c === maxF).map(([v]) => v) : [];

    const sqDiff = nums.reduce((acc, x) => acc + (x - mean) ** 2, 0);
    const popVar = sqDiff / n;
    const sampVar = n > 1 ? sqDiff / (n - 1) : 0;

    const q1 = calcPercentile(sorted, 25);
    const q3 = calcPercentile(sorted, 75);
    const iqr = q3 - q1;
    const outliers = sorted.filter((x) => x < q1 - 1.5 * iqr || x > q3 + 1.5 * iqr);

    return {
      n,
      sum,
      mean,
      median,
      mode: modes.length ? modes.join(', ') : 'None',
      min: sorted[0],
      max: sorted[n - 1],
      range: sorted[n - 1] - sorted[0],
      popVar,
      sampVar,
      popStd: Math.sqrt(popVar),
      sampStd: Math.sqrt(sampVar),
      q1,
      q3,
      iqr,
      outliers: outliers.length ? outliers.join(', ') : 'None',
      customP: calcPercentile(sorted, pct),
    };
  }, [input, pct]);

  return (
    <div className="space-y-4">
      <textarea
        value={input}
        onChange={(e) => setInput(e.target.value)}
        rows={4}
        placeholder="Enter numbers separated by commas, spaces, or newlines..."
        className="glass-recessed w-full rounded-md p-4 font-mono text-xs focus:outline-none"
      />

      <div className="glass-recessed rounded-md p-3 flex items-center gap-4">
        <span className="font-mono text-xs">Target Percentile: P{pct}</span>
        <input
          type="range"
          min={1}
          max={99}
          value={pct}
          onChange={(e) => setPct(Number(e.target.value))}
          className="flex-1"
        />
        <span className="font-mono text-xs font-bold text-[var(--accent)]">
          {stats ? stats.customP.toFixed(3) : '—'}
        </span>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            ['Count (N)', stats.n],
            ['Sum', stats.sum.toFixed(3)],
            ['Mean', stats.mean.toFixed(4)],
            ['Median (P50)', stats.median.toFixed(4)],
            ['Mode', stats.mode],
            ['Min / Max', `${stats.min} / ${stats.max}`],
            ['Sample Std Dev (s)', stats.sampStd.toFixed(4)],
            ['Pop Std Dev (σ)', stats.popStd.toFixed(4)],
            ['Sample Variance', stats.sampVar.toFixed(4)],
            ['Q1 / Q3', `${stats.q1.toFixed(2)} / ${stats.q3.toFixed(2)}`],
            ['IQR', stats.iqr.toFixed(3)],
            ['Outliers (1.5×IQR)', stats.outliers],
          ].map(([label, val]) => (
            <div key={String(label)} className="glass-recessed rounded-md p-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                {label}
              </div>
              <div className="mt-1 font-mono text-xs font-bold text-[var(--text-primary)]">
                {val}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
