import React, { useState, useMemo } from 'react';
import { Copy, Check, RefreshCw } from 'lucide-react';

function useCopyFlag() {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const copy = async (text: string, key = 'default') => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
  };
  return { copiedKey, copy };
}

function analyzeTextMetrics(text: string, wpm = 220) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/) : [];
  const chars = text.length;
  const charsNoSpaces = text.replace(/\s/g, '').length;
  const bytes = new TextEncoder().encode(text).length;
  const lines = text ? text.split(/\r?\n/) : [];
  const blankLines = lines.filter((l) => !l.trim()).length;
  const longestLine = lines.reduce((acc, l) => (l.length > acc.length ? l : acc), '');
  const sentences = trimmed
    ? trimmed
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
    : [];
  const paragraphs = trimmed
    ? trimmed
        .split(/\r?\n\s*\r?\n/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [];
  const readSec = Math.round((words.length / Math.max(60, wpm)) * 60);
  const speakSec = Math.round((words.length / 135) * 60);
  const avgWordLen = words.length
    ? (words.reduce((s, w) => s + w.replace(/[^a-zA-Z0-9]/g, '').length, 0) / words.length).toFixed(1)
    : '0';
  const avgSentenceWords = sentences.length ? (words.length / sentences.length).toFixed(1) : '0';

  return {
    words: words.length,
    wordList: words,
    chars,
    charsNoSpaces,
    bytes,
    lines,
    blankLines,
    longestLine,
    sentences,
    paragraphs,
    readSec,
    speakSec,
    avgWordLen,
    avgSentenceWords,
  };
}

function fmtDuration(sec: number): string {
  if (sec < 60) return `${sec}s`;
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}m ${s}s`;
}

/* ---------------- 1. TEXT ANALYZER, CHAR COUNTER & READING TIME ---------------- */
export const TextAnalysisTool: React.FC<{
  mode: 'analyzer' | 'characters' | 'reading-time' | 'sentences' | 'paragraphs' | 'lines';
}> = ({ mode }) => {
  const [text, setText] = useState(
    'Jellykit processes everything locally inside your browser tab.\n\nNo files leave your device. Counts, readability metrics, and line statistics update live as you type or paste.'
  );
  const [wpm, setWpm] = useState(220);

  const m = useMemo(() => analyzeTextMetrics(text, wpm), [text, wpm]);

  return (
    <div className="space-y-4">
      {mode === 'reading-time' && (
        <label className="flex items-center gap-3 text-xs text-[var(--text-secondary)]">
          <span>Reading Speed (WPM):</span>
          <input
            type="range"
            min={120}
            max={400}
            step={10}
            value={wpm}
            onChange={(e) => setWpm(Number(e.target.value))}
            className="w-48"
          />
          <span className="font-mono font-bold text-[var(--text-primary)]">{wpm} wpm</span>
        </label>
      )}

      <textarea
        rows={8}
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Type or paste text..."
        className="glass-recessed w-full rounded-lg p-3.5 text-sm leading-relaxed text-[var(--text-primary)] focus:outline-none"
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {mode === 'characters' && (
          <>
            <StatCard label="Characters" value={m.chars.toLocaleString()} />
            <StatCard label="No Spaces" value={m.charsNoSpaces.toLocaleString()} />
            <StatCard label="UTF-8 Bytes" value={m.bytes.toLocaleString()} />
            <StatCard label="Words" value={m.words.toLocaleString()} />
          </>
        )}
        {mode === 'reading-time' && (
          <>
            <StatCard label="Reading Time" value={fmtDuration(m.readSec)} />
            <StatCard label="Speaking Time" value={fmtDuration(m.speakSec)} />
            <StatCard label="Words" value={m.words.toLocaleString()} />
            <StatCard label="Characters" value={m.chars.toLocaleString()} />
          </>
        )}
        {mode === 'sentences' && (
          <>
            <StatCard label="Sentences" value={String(m.sentences.length)} />
            <StatCard label="Avg Words / Sentence" value={m.avgSentenceWords} />
            <StatCard label="Words" value={String(m.words)} />
            <StatCard label="Avg Word Length" value={`${m.avgWordLen} ch`} />
          </>
        )}
        {mode === 'paragraphs' && (
          <>
            <StatCard label="Paragraphs" value={String(m.paragraphs.length)} />
            <StatCard label="Words" value={String(m.words)} />
            <StatCard
              label="Avg Words / Para"
              value={m.paragraphs.length ? (m.words / m.paragraphs.length).toFixed(1) : '0'}
            />
            <StatCard label="Sentences" value={String(m.sentences.length)} />
          </>
        )}
        {mode === 'lines' && (
          <>
            <StatCard label="Total Lines" value={String(m.lines.length)} />
            <StatCard label="Non-Empty Lines" value={String(m.lines.length - m.blankLines)} />
            <StatCard label="Blank Lines" value={String(m.blankLines)} />
            <StatCard label="Longest Line" value={`${m.longestLine.length} ch`} />
          </>
        )}
        {mode === 'analyzer' && (
          <>
            <StatCard label="Words" value={m.words.toLocaleString()} />
            <StatCard label="Characters" value={m.chars.toLocaleString()} />
            <StatCard label="Sentences" value={String(m.sentences.length)} />
            <StatCard label="Paragraphs" value={String(m.paragraphs.length)} />
            <StatCard label="Read Time" value={fmtDuration(m.readSec)} />
            <StatCard label="Speak Time" value={fmtDuration(m.speakSec)} />
            <StatCard label="Avg Word Len" value={`${m.avgWordLen} ch`} />
            <StatCard label="UTF-8 Bytes" value={m.bytes.toLocaleString()} />
          </>
        )}
      </div>

      {mode === 'paragraphs' && m.paragraphs.length > 0 && (
        <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)] text-xs">
          {m.paragraphs.map((p, i) => (
            <div key={i} className="flex items-center justify-between gap-3 px-3.5 py-2">
              <span className="truncate text-[var(--text-secondary)]">
                #{i + 1}: {p}
              </span>
              <span className="shrink-0 font-mono font-bold text-[var(--accent)]">
                {p.split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const StatCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="glass-recessed rounded-lg p-3.5">
    <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{label}</div>
    <div className="mt-1 font-mono text-lg font-bold text-[var(--text-primary)]">{value}</div>
  </div>
);

/* ---------------- 2. DUPLICATE WORD & REPEATED PHRASE FINDERS ---------------- */
export const DuplicateAnalysisTool: React.FC<{ mode: 'words' | 'phrases' }> = ({ mode }) => {
  const [text, setText] = useState(
    'This is the the quick sample text. Local browser tools run in the browser and stay in the browser with zero uploads.'
  );
  const [ngramLen, setNgramLen] = useState(3);

  const findings = useMemo(() => {
    const words = (text.toLowerCase().match(/[a-z0-9']+/g) ?? []);
    if (mode === 'words') {
      const counts = new Map<string, number>();
      const consecutive: string[] = [];
      words.forEach((w, idx) => {
        counts.set(w, (counts.get(w) ?? 0) + 1);
        if (idx > 0 && words[idx - 1] === w) consecutive.push(`"${w} ${w}"`);
      });
      const repeated = Array.from(counts.entries())
        .filter(([, c]) => c > 1)
        .sort((a, b) => b[1] - a[1]);
      return { consecutive: Array.from(new Set(consecutive)), repeated };
    }

    const phrases = new Map<string, number>();
    for (let i = 0; i <= words.length - ngramLen; i++) {
      const p = words.slice(i, i + ngramLen).join(' ');
      phrases.set(p, (phrases.get(p) ?? 0) + 1);
    }
    const repeated = Array.from(phrases.entries())
      .filter(([, c]) => c > 1)
      .sort((a, b) => b[1] - a[1]);
    return { consecutive: [] as string[], repeated };
  }, [text, mode, ngramLen]);

  return (
    <div className="space-y-4">
      {mode === 'phrases' && (
        <label className="flex items-center gap-2 text-xs text-[var(--text-secondary)]">
          <span>Phrase Length (words):</span>
          <select
            value={ngramLen}
            onChange={(e) => setNgramLen(Number(e.target.value))}
            className="glass-pill rounded-md px-2.5 py-1.5 text-xs font-semibold bg-transparent"
          >
            {[2, 3, 4, 5].map((n) => (
              <option key={n} value={n} className="bg-white dark:bg-slate-900">{n} words</option>
            ))}
          </select>
        </label>
      )}

      <textarea
        rows={7}
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="glass-recessed w-full rounded-lg p-3.5 text-sm text-[var(--text-primary)] focus:outline-none"
      />

      {mode === 'words' && findings.consecutive.length > 0 && (
        <div className="rounded-lg bg-amber-500/15 border border-amber-500/30 px-4 py-2.5 font-mono text-xs text-amber-800 dark:text-amber-300">
          Accidental consecutive repeats: {findings.consecutive.join(', ')}
        </div>
      )}

      <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)] font-mono text-xs">
        {findings.repeated.length === 0 ? (
          <div className="px-4 py-3 text-[var(--text-muted)]">No repeated items found.</div>
        ) : (
          findings.repeated.slice(0, 40).map(([item, count]) => (
            <div key={item} className="flex items-center justify-between px-4 py-2">
              <span className="text-[var(--text-primary)]">{item}</span>
              <span className="font-bold text-[var(--accent)]">{count}×</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

/* ---------------- 3. LOREM IPSUM GENERATOR ---------------- */
const LOREM_WORDS = (
  'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua ut enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur'
).split(' ');

export const LoremIpsumTool: React.FC = () => {
  const [unit, setUnit] = useState<'paragraphs' | 'sentences' | 'words'>('paragraphs');
  const [count, setCount] = useState(3);
  const [seed, setSeed] = useState(0);
  const { copiedKey, copy } = useCopyFlag();

  const output = useMemo(() => {
    const makeSentence = (offset: number, len = 12) => {
      const words = Array.from({ length: len }, (_, i) => LOREM_WORDS[(offset + i * 3 + seed) % LOREM_WORDS.length]);
      words[0] = words[0][0].toUpperCase() + words[0].slice(1);
      return `${words.join(' ')}.`;
    };
    if (unit === 'words') {
      return Array.from({ length: count }, (_, i) => LOREM_WORDS[(i + seed) % LOREM_WORDS.length]).join(' ');
    }
    if (unit === 'sentences') {
      return Array.from({ length: count }, (_, i) => makeSentence(i * 7, 10 + (i % 6))).join(' ');
    }
    return Array.from({ length: count }, (_, p) =>
      Array.from({ length: 4 }, (_, s) => makeSentence(p * 19 + s * 5, 11 + (s % 5))).join(' ')
    ).join('\n\n');
  }, [unit, count, seed]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={unit}
          onChange={(e) => setUnit(e.target.value as typeof unit)}
          className="glass-pill rounded-md px-3 py-2 text-xs font-semibold bg-transparent"
        >
          <option value="paragraphs" className="bg-white dark:bg-slate-900">Paragraphs</option>
          <option value="sentences" className="bg-white dark:bg-slate-900">Sentences</option>
          <option value="words" className="bg-white dark:bg-slate-900">Words</option>
        </select>
        <input
          type="number"
          min={1}
          max={100}
          value={count}
          onChange={(e) => setCount(Math.max(1, Math.min(100, Number(e.target.value))))}
          className="glass-recessed w-20 rounded-md px-3 py-2 font-mono text-xs text-center"
        />
        <button
          type="button"
          onClick={() => setSeed((s) => s + 1)}
          className="glass-pill inline-flex items-center gap-1 rounded-md px-3 py-2 text-xs font-semibold"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Shuffle
        </button>
        <button
          type="button"
          onClick={() => void copy(output, 'lorem')}
          className="hw-primary inline-flex items-center gap-1 rounded-md px-4 py-2 text-xs font-semibold"
        >
          {copiedKey === 'lorem' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copiedKey === 'lorem' ? 'Copied' : 'Copy Text'}
        </button>
      </div>
      <div className="glass-recessed rounded-lg p-4 text-sm leading-relaxed whitespace-pre-wrap text-[var(--text-primary)]">
        {output}
      </div>
    </div>
  );
};

/* ---------------- 4. ALL-IN-ONE CASE CONVERTER ---------------- */
export const AllCaseConverterTool: React.FC = () => {
  const [input, setInput] = useState('Jellykit Text & Developer Tools');
  const { copiedKey, copy } = useCopyFlag();

  const words = useMemo(
    () =>
      input
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/[^a-zA-Z0-9]+/g, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean),
    [input]
  );

  const variants = useMemo(
    () => [
      { label: 'UPPERCASE', val: input.toUpperCase() },
      { label: 'lowercase', val: input.toLowerCase() },
      { label: 'Title Case', val: input.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase()) },
      {
        label: 'Sentence case',
        val: input.trim() ? input.trim()[0].toUpperCase() + input.trim().slice(1).toLowerCase() : '',
      },
      {
        label: 'camelCase',
        val: words.map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase())).join(''),
      },
      { label: 'PascalCase', val: words.map((w) => w[0].toUpperCase() + w.slice(1).toLowerCase()).join('') },
      { label: 'snake_case', val: words.map((w) => w.toLowerCase()).join('_') },
      { label: 'kebab-case', val: words.map((w) => w.toLowerCase()).join('-') },
      { label: 'CONSTANT_CASE', val: words.map((w) => w.toUpperCase()).join('_') },
      { label: 'dot.case', val: words.map((w) => w.toLowerCase()).join('.') },
      { label: 'path/case', val: words.map((w) => w.toLowerCase()).join('/') },
      {
        label: 'URL Slug',
        val: input
          .normalize('NFKD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, ''),
      },
    ],
    [input, words]
  );

  return (
    <div className="space-y-4">
      <textarea
        rows={3}
        value={input}
        onChange={(e) => setInput(e.target.value)}
        className="glass-recessed w-full rounded-lg p-3.5 font-mono text-sm text-[var(--text-primary)] focus:outline-none"
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
        {variants.map((v) => (
          <div key={v.label} className="glass-recessed rounded-lg p-3 flex flex-col justify-between gap-1.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{v.label}</span>
              <button
                type="button"
                onClick={() => void copy(v.val, v.label)}
                className="text-[11px] font-semibold text-[var(--accent)]"
              >
                {copiedKey === v.label ? 'Copied' : 'Copy'}
              </button>
            </div>
            <div className="font-mono text-xs break-all text-[var(--text-primary)]">{v.val || '—'}</div>
          </div>
        ))}
      </div>
    </div>
  );
};
