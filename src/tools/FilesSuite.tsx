import React, { useState, useEffect, useMemo, useRef } from 'react';
import JSZip from 'jszip';
import {
  Download,
  FolderOpen,
  File as FileIcon,
  ShieldCheck,
  AlertTriangle,
  Lock,
  Unlock,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- MAGIC BYTES & SHARED HELPERS ---------------- */
interface MagicMatch {
  format: string;
  mime: string;
  exts: string[];
  signature: string;
}

function detectMagicBytes(bytes: Uint8Array, fileName = ''): MagicMatch {
  const hex = (n: number) =>
    Array.from(bytes.slice(0, n))
      .map((b) => b.toString(16).toUpperCase().padStart(2, '0'))
      .join(' ');
  const startsWith = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
  const ascii = (start: number, len: number) =>
    String.fromCharCode(...Array.from(bytes.slice(start, start + len)));

  if (startsWith(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    return { format: 'PNG Image', mime: 'image/png', exts: ['png'], signature: hex(8) };
  }
  if (startsWith(0xff, 0xd8, 0xff)) {
    return { format: 'JPEG Image', mime: 'image/jpeg', exts: ['jpg', 'jpeg'], signature: hex(3) };
  }
  if (ascii(0, 6) === 'GIF87a' || ascii(0, 6) === 'GIF89a') {
    return { format: 'GIF Image', mime: 'image/gif', exts: ['gif'], signature: hex(6) };
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WEBP') {
    return { format: 'WebP Image', mime: 'image/webp', exts: ['webp'], signature: hex(12) };
  }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 4) === 'WAVE') {
    return { format: 'WAV Audio', mime: 'audio/wav', exts: ['wav'], signature: hex(12) };
  }
  if (ascii(0, 5) === '%PDF-') {
    return { format: 'PDF Document', mime: 'application/pdf', exts: ['pdf'], signature: hex(5) };
  }
  if (startsWith(0x50, 0x4b, 0x03, 0x04) || startsWith(0x50, 0x4b, 0x05, 0x06)) {
    const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
    if (ext === 'docx') return { format: 'Word Document (OOXML ZIP)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', exts: ['docx', 'zip'], signature: hex(4) };
    if (ext === 'xlsx') return { format: 'Excel Workbook (OOXML ZIP)', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', exts: ['xlsx', 'zip'], signature: hex(4) };
    if (ext === 'pptx') return { format: 'PowerPoint Presentation (OOXML ZIP)', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', exts: ['pptx', 'zip'], signature: hex(4) };
    return { format: 'ZIP Archive', mime: 'application/zip', exts: ['zip', 'jar', 'apk'], signature: hex(4) };
  }
  if (startsWith(0x1f, 0x8b)) {
    return { format: 'GZIP Archive', mime: 'application/gzip', exts: ['gz', 'tgz'], signature: hex(2) };
  }
  if (startsWith(0x00, 0x61, 0x73, 0x6d)) {
    return { format: 'WebAssembly (WASM)', mime: 'application/wasm', exts: ['wasm'], signature: hex(4) };
  }
  if (ascii(0, 4) === 'ID3' || startsWith(0xff, 0xfb)) {
    return { format: 'MP3 Audio', mime: 'audio/mpeg', exts: ['mp3'], signature: hex(3) };
  }
  if (ascii(0, 4) === 'fLaC') {
    return { format: 'FLAC Audio', mime: 'audio/flac', exts: ['flac'], signature: hex(4) };
  }
  if (ascii(4, 4) === 'ftyp') {
    return { format: 'MP4 / ISO Media', mime: 'video/mp4', exts: ['mp4', 'm4a', 'mov', 'avif'], signature: hex(12) };
  }
  if (ascii(0, 4) === 'JKF1') {
    return { format: 'Jellykit Encrypted File', mime: 'application/octet-stream', exts: ['enc'], signature: hex(4) };
  }
  if (ascii(0, 15) === 'SQLite format 3') {
    return { format: 'SQLite 3 Database', mime: 'application/vnd.sqlite3', exts: ['sqlite', 'db'], signature: hex(16) };
  }
  if (startsWith(0x4d, 0x5a)) {
    return { format: 'Windows PE Executable (MZ)', mime: 'application/vnd.microsoft.portable-executable', exts: ['exe', 'dll'], signature: hex(2) };
  }
  if (startsWith(0x7f, 0x45, 0x4c, 0x46)) {
    return { format: 'Linux ELF Binary', mime: 'application/x-elf', exts: ['elf', 'so'], signature: hex(4) };
  }

  // Check if text-based
  const textSample = new TextDecoder('utf-8', { fatal: false }).decode(bytes.slice(0, 1024));
  const nonPrintable = Array.from(bytes.slice(0, 512)).filter(
    (b) => b < 9 || (b > 13 && b < 32)
  ).length;
  if (nonPrintable === 0) {
    const t = textSample.trimStart();
    if (t.startsWith('<svg')) return { format: 'SVG Vector Graphic', mime: 'image/svg+xml', exts: ['svg'], signature: hex(4) };
    if (t.startsWith('<!DOCTYPE html') || t.startsWith('<html')) return { format: 'HTML Document', mime: 'text/html', exts: ['html', 'htm'], signature: hex(4) };
    if (t.startsWith('<?xml')) return { format: 'XML Document', mime: 'application/xml', exts: ['xml'], signature: hex(5) };
    if (t.startsWith('{') || t.startsWith('[')) return { format: 'JSON / Text Data', mime: 'application/json', exts: ['json', 'txt'], signature: hex(4) };
    return { format: 'Plain Text (UTF-8)', mime: 'text/plain', exts: ['txt', 'md', 'csv', 'ts', 'js', 'css', 'log'], signature: hex(4) };
  }

  return { format: 'Unknown Binary', mime: 'application/octet-stream', exts: [], signature: hex(8) };
}

async function sha256Hex(buf: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buf);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

const FolderButton: React.FC<{ onFiles: (files: File[]) => void; label?: string }> = ({
  onFiles,
  label = 'Choose Folder',
}) => {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        multiple
        className="hidden"
        {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) onFiles(files);
          e.target.value = '';
        }}
      />
      <button
        type="button"
        onClick={() => ref.current?.click()}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
      >
        <FolderOpen className="h-3.5 w-3.5 text-[var(--accent)]" />
        {label}
      </button>
    </>
  );
};

/* ---------------- 1. FILE INSPECTOR & FILE TYPE DETECTOR ---------------- */
export const FileInspectorTool: React.FC<{
  mode: 'inspector' | 'type-detector';
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [results, setResults] = useState<
    {
      file: File;
      magic: MagicMatch;
      ext: string;
      mismatch: boolean;
      sha256: string;
      hexRows: { off: string; hex: string; ascii: string }[];
      previewUrl?: string;
    }[]
  >([]);

  const inspectFiles = async (incoming: File[]) => {
    const target = mode === 'inspector' ? incoming.slice(0, 1) : incoming;
    const out = await Promise.all(
      target.map(async (file) => {
        onRecordFile(file);
        const headBuf = await file.slice(0, 2048).arrayBuffer();
        const headBytes = new Uint8Array(headBuf);
        const magic = detectMagicBytes(headBytes, file.name);
        const ext = file.name.includes('.') ? file.name.split('.').pop()!.toLowerCase() : '';
        const mismatch = Boolean(ext && magic.exts.length > 0 && !magic.exts.includes(ext));
        const sha256 =
          mode === 'inspector' && file.size <= 128 * 1024 * 1024
            ? await sha256Hex(await file.arrayBuffer())
            : '';

        const hexRows: { off: string; hex: string; ascii: string }[] = [];
        for (let i = 0; i < Math.min(headBytes.length, 512); i += 16) {
          const slice = headBytes.slice(i, i + 16);
          hexRows.push({
            off: i.toString(16).padStart(4, '0'),
            hex: Array.from(slice)
              .map((b) => b.toString(16).padStart(2, '0'))
              .join(' ')
              .padEnd(47, ' '),
            ascii: Array.from(slice)
              .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
              .join(''),
          });
        }
        const previewUrl = magic.mime.startsWith('image/') && !magic.mime.includes('svg')
          ? URL.createObjectURL(file)
          : undefined;
        return { file, magic, ext, mismatch, sha256, hexRows, previewUrl };
      })
    );
    setResults(out);
  };

  useEffect(() => {
    if (initialPayload?.file) void inspectFiles([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        multiple={mode === 'type-detector'}
        label={
          mode === 'inspector'
            ? 'Drop any file to inspect signature, metadata, hash & hex'
            : 'Drop file(s) to identify true format from magic bytes'
        }
        hint="Runs 100% locally in memory — never uploaded"
        onFiles={(f) => void inspectFiles(f)}
      />

      {results.map((r) => (
        <div key={`${r.file.name}-${r.file.size}`} className="glass-recessed rounded-lg p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-plate)] pb-3">
            <div>
              <div className="text-sm font-bold text-[var(--text-primary)]">{r.file.name}</div>
              <div className="font-mono text-xs text-[var(--text-secondary)]">
                Detected: <strong className="text-[var(--accent)]">{r.magic.format}</strong> ({r.magic.mime})
              </div>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                r.mismatch
                  ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                  : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {r.mismatch ? <AlertTriangle className="h-3.5 w-3.5" /> : <ShieldCheck className="h-3.5 w-3.5" />}
              {r.mismatch
                ? `Extension mismatch (.${r.ext} vs ${r.magic.exts.join('/')})`
                : 'Extension matches signature'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[
              ['Size', `${formatBytes(r.file.size)} (${r.file.size.toLocaleString()} B)`],
              ['Modified', new Date(r.file.lastModified).toLocaleString()],
              ['Magic Bytes', r.magic.signature || '—'],
              ['Browser MIME', r.file.type || 'Not reported'],
            ].map(([k, v]) => (
              <div key={k} className="glass-panel rounded-md p-2.5">
                <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                <div className="mt-0.5 font-mono text-xs font-semibold break-all text-[var(--text-primary)]">{v}</div>
              </div>
            ))}
          </div>

          {r.sha256 && (
            <div className="glass-panel rounded-md p-3">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">SHA-256</div>
              <div className="mt-0.5 font-mono text-xs break-all text-[var(--text-primary)]">{r.sha256}</div>
            </div>
          )}

          {r.previewUrl && (
            <img src={r.previewUrl} alt={r.file.name} className="max-h-48 rounded-lg border border-[var(--border-plate)]" />
          )}

          {mode === 'inspector' && (
            <div className="glass-panel rounded-md p-3 overflow-x-auto font-mono text-[11px] max-h-60 overflow-y-auto space-y-0.5">
              <div className="text-[10px] uppercase text-[var(--text-muted)] mb-1">First 512 Bytes (Hex &amp; ASCII)</div>
              {r.hexRows.map((row) => (
                <div key={row.off} className="flex gap-4 whitespace-pre">
                  <span className="text-[var(--text-muted)]">{row.off}</span>
                  <span className="text-[var(--text-primary)]">{row.hex}</span>
                  <span className="text-[var(--accent)]">{row.ascii}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
};

/* ---------------- 2. FILE SIZE ANALYZER & FOLDER OVERVIEW ---------------- */
function classifyExtension(name: string): string {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'avif', 'ico', 'bmp'].includes(ext)) return 'Images';
  if (['pdf', 'doc', 'docx', 'ppt', 'pptx', 'xls', 'xlsx', 'txt', 'md'].includes(ext)) return 'Documents';
  if (['mp4', 'mov', 'webm', 'mkv', 'mp3', 'wav', 'ogg', 'flac'].includes(ext)) return 'Media';
  if (['zip', 'tar', 'gz', '7z', 'rar'].includes(ext)) return 'Archives';
  if (['ts', 'tsx', 'js', 'jsx', 'json', 'html', 'css', 'py', 'go', 'rs', 'sql', 'yaml', 'yml'].includes(ext)) return 'Code & Data';
  return 'Other';
}

export const FolderSizeAnalyzerTool: React.FC<{ mode: 'size' | 'folder' }> = ({ mode }) => {
  const [files, setFiles] = useState<File[]>([]);

  const stats = useMemo(() => {
    const totalSize = files.reduce((s, f) => s + f.size, 0);
    const byCat = new Map<string, { count: number; size: number }>();
    const byExt = new Map<string, { count: number; size: number }>();

    for (const f of files) {
      const cat = classifyExtension(f.name);
      const prevCat = byCat.get(cat) ?? { count: 0, size: 0 };
      byCat.set(cat, { count: prevCat.count + 1, size: prevCat.size + f.size });

      const ext = f.name.includes('.') ? `.${f.name.split('.').pop()!.toLowerCase()}` : '(none)';
      const prevExt = byExt.get(ext) ?? { count: 0, size: 0 };
      byExt.set(ext, { count: prevExt.count + 1, size: prevExt.size + f.size });
    }

    return {
      totalSize,
      categories: Array.from(byCat.entries()).sort((a, b) => b[1].size - a[1].size),
      extensions: Array.from(byExt.entries()).sort((a, b) => b[1].count - a[1].count),
      largest: [...files].sort((a, b) => b.size - a.size).slice(0, 20),
    };
  }, [files]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FolderButton onFiles={setFiles} label="Select Folder to Scan" />
        {files.length > 0 && (
          <button type="button" onClick={() => setFiles([])} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold">
            Clear ({files.length} files)
          </button>
        )}
      </div>

      <ToolFileDrop
        multiple
        label="Or drop multiple files here"
        hint="Files and folders are analyzed locally in browser memory"
        onFiles={setFiles}
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Total Files</div>
              <div className="mt-1 font-mono text-xl font-bold">{files.length.toLocaleString()}</div>
            </div>
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Total Size</div>
              <div className="mt-1 font-mono text-xl font-bold text-[var(--accent)]">{formatBytes(stats.totalSize)}</div>
            </div>
            <div className="glass-recessed rounded-lg p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Unique Extensions</div>
              <div className="mt-1 font-mono text-xl font-bold">{stats.extensions.length}</div>
            </div>
          </div>

          <div className="glass-recessed rounded-lg p-4 space-y-2.5">
            <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Breakdown by Category</div>
            {stats.categories.map(([cat, info]) => {
              const pct = stats.totalSize > 0 ? Math.round((info.size / stats.totalSize) * 100) : 0;
              return (
                <div key={cat} className="space-y-1 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="font-semibold">{cat} ({info.count} files)</span>
                    <span>{formatBytes(info.size)} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--surface-plate)] overflow-hidden">
                    <div className="h-full bg-[var(--accent)]" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>

          {mode === 'size' ? (
            <div className="glass-recessed rounded-lg p-4 space-y-2">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Largest Files</div>
              <div className="divide-y divide-[var(--hairline)] font-mono text-xs">
                {stats.largest.map((f, i) => (
                  <div key={`${f.name}-${i}`} className="flex items-center justify-between gap-2 py-1.5">
                    <span className="truncate">{f.webkitRelativePath || f.name}</span>
                    <span className="shrink-0 font-bold text-[var(--accent)]">{formatBytes(f.size)}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="glass-recessed rounded-lg p-4 flex flex-wrap gap-2">
              {stats.extensions.map(([ext, info]) => (
                <span key={ext} className="glass-pill rounded-md px-2.5 py-1 font-mono text-xs">
                  {ext}: <strong>{info.count}</strong> ({formatBytes(info.size)})
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 3. BATCH RENAME (DOWNLOAD AS ZIP) ---------------- */
export const BatchRenameTool: React.FC<{ onRecordFile: (f: File) => void }> = ({ onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [prefix, setPrefix] = useState('');
  const [suffix, setSuffix] = useState('');
  const [find, setFind] = useState(' ');
  const [replace, setReplace] = useState('-');
  const [caseMode, setCaseMode] = useState<'keep' | 'lower' | 'upper'>('keep');
  const [addNumbering, setAddNumbering] = useState(false);
  const [startNum, setStartNum] = useState(1);
  const [busy, setBusy] = useState(false);

  const addFiles = (incoming: File[]) => {
    incoming.forEach(onRecordFile);
    setFiles((prev) => [...prev, ...incoming]);
  };

  const renamed = useMemo(() => {
    return files.map((f, idx) => {
      const dot = f.name.lastIndexOf('.');
      const stemOrig = dot > 0 ? f.name.slice(0, dot) : f.name;
      const ext = dot > 0 ? f.name.slice(dot) : '';
      let stem = find ? stemOrig.split(find).join(replace) : stemOrig;
      if (caseMode === 'lower') stem = stem.toLowerCase();
      if (caseMode === 'upper') stem = stem.toUpperCase();
      const num = addNumbering ? `${String(startNum + idx).padStart(3, '0')}-` : '';
      return { file: f, newName: `${prefix}${num}${stem}${suffix}${ext}` };
    });
  }, [files, prefix, suffix, find, replace, caseMode, addNumbering, startNum]);

  const downloadZip = async () => {
    if (renamed.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const item of renamed) {
        zip.file(item.newName, await item.file.arrayBuffer());
      }
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, 'renamed-files.zip');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FolderButton onFiles={addFiles} label="Add Folder" />
        {files.length > 0 && (
          <button type="button" onClick={() => setFiles([])} className="glass-pill rounded-md px-3 py-2 text-xs font-semibold">
            Clear ({files.length})
          </button>
        )}
      </div>

      <ToolFileDrop
        multiple
        label="Drop multiple files to batch rename"
        hint="Preview new filenames live, then download as a ZIP (browsers cannot overwrite files on disk)"
        onFiles={addFiles}
      />

      {files.length > 0 && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
            <label className="space-y-1"><span>Prefix</span><input type="text" value={prefix} onChange={(e) => setPrefix(e.target.value)} className="glass-recessed w-full rounded px-2.5 py-1.5 font-mono" /></label>
            <label className="space-y-1"><span>Suffix</span><input type="text" value={suffix} onChange={(e) => setSuffix(e.target.value)} className="glass-recessed w-full rounded px-2.5 py-1.5 font-mono" /></label>
            <label className="space-y-1"><span>Find</span><input type="text" value={find} onChange={(e) => setFind(e.target.value)} className="glass-recessed w-full rounded px-2.5 py-1.5 font-mono" /></label>
            <label className="space-y-1"><span>Replace</span><input type="text" value={replace} onChange={(e) => setReplace(e.target.value)} className="glass-recessed w-full rounded px-2.5 py-1.5 font-mono" /></label>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            <select value={caseMode} onChange={(e) => setCaseMode(e.target.value as typeof caseMode)} className="glass-pill rounded-md px-3 py-1.5 font-semibold bg-transparent">
              <option value="keep" className="bg-white dark:bg-slate-900">Keep Case</option>
              <option value="lower" className="bg-white dark:bg-slate-900">lowercase</option>
              <option value="upper" className="bg-white dark:bg-slate-900">UPPERCASE</option>
            </select>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input type="checkbox" checked={addNumbering} onChange={(e) => setAddNumbering(e.target.checked)} />
              <span>Add numbering starting at</span>
            </label>
            {addNumbering && (
              <input type="number" value={startNum} onChange={(e) => setStartNum(Number(e.target.value))} className="glass-recessed w-16 rounded px-2 py-1 font-mono text-center" />
            )}
            <button type="button" disabled={busy} onClick={() => void downloadZip()} className="hw-primary ml-auto inline-flex items-center gap-1.5 rounded-md px-4 py-2 font-semibold">
              <Download className="h-3.5 w-3.5" />
              {busy ? 'Zipping...' : `Download Renamed ZIP (${renamed.length})`}
            </button>
          </div>

          <div className="glass-recessed rounded-lg divide-y divide-[var(--hairline)] max-h-64 overflow-y-auto font-mono text-xs">
            {renamed.map((item, i) => (
              <div key={i} className="grid grid-cols-1 sm:grid-cols-2 gap-2 px-3.5 py-2">
                <span className="truncate text-[var(--text-muted)]">{item.file.name}</span>
                <span className="truncate font-bold text-[var(--accent)]">→ {item.newName}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 4. DUPLICATE FILE FINDER & FILE COMPARE ---------------- */
export const DuplicateFilesTool: React.FC = () => {
  const [groups, setGroups] = useState<{ hash: string; size: number; files: File[] }[]>([]);
  const [scannedCount, setScannedCount] = useState(0);
  const [busy, setBusy] = useState(false);

  const scanFiles = async (incoming: File[]) => {
    setBusy(true);
    setScannedCount(incoming.length);
    try {
      const map = new Map<string, File[]>();
      for (const f of incoming) {
        const hash = await sha256Hex(await f.arrayBuffer());
        const list = map.get(hash) ?? [];
        list.push(f);
        map.set(hash, list);
      }
      const dupes = Array.from(map.entries())
        .filter(([, list]) => list.length > 1)
        .map(([hash, list]) => ({ hash, size: list[0].size, files: list }));
      setGroups(dupes);
    } finally {
      setBusy(false);
    }
  };

  const wastedBytes = groups.reduce((s, g) => s + g.size * (g.files.length - 1), 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <FolderButton onFiles={(f) => void scanFiles(f)} label="Scan Folder for Duplicates" />
      </div>
      <ToolFileDrop
        multiple
        label="Drop multiple files to find exact content duplicates"
        hint="Compares SHA-256 hashes locally — catches duplicates even with different filenames"
        onFiles={(f) => void scanFiles(f)}
      />

      {busy && <div className="font-mono text-xs text-[var(--accent)]">Hashing files locally...</div>}

      {!busy && scannedCount > 0 && (
        <div className="space-y-3">
          <div className="glass-recessed rounded-lg p-3.5 font-mono text-xs flex flex-wrap justify-between gap-2">
            <span>Scanned <strong>{scannedCount}</strong> files · Found <strong>{groups.length}</strong> duplicate group(s)</span>
            <span className="text-[var(--accent)] font-bold">Duplicate size: {formatBytes(wastedBytes)}</span>
          </div>
          {groups.map((g) => (
            <div key={g.hash} className="glass-recessed rounded-lg p-3.5 space-y-1.5">
              <div className="font-mono text-[10px] text-[var(--text-muted)]">
                SHA-256: {g.hash.slice(0, 24)}… · {formatBytes(g.size)} each
              </div>
              {g.files.map((f, i) => (
                <div key={i} className="font-mono text-xs text-[var(--text-primary)] flex items-center gap-2">
                  <FileIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span>{f.webkitRelativePath || f.name}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const FileCompareTool: React.FC = () => {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [result, setResult] = useState<{
    identical: boolean;
    hashA: string;
    hashB: string;
    firstDiffOffset: number | null;
  } | null>(null);

  useEffect(() => {
    if (!fileA || !fileB) return;
    let active = true;
    const compare = async () => {
      const [bufA, bufB] = await Promise.all([fileA.arrayBuffer(), fileB.arrayBuffer()]);
      const [hashA, hashB] = await Promise.all([sha256Hex(bufA), sha256Hex(bufB)]);
      const bytesA = new Uint8Array(bufA);
      const bytesB = new Uint8Array(bufB);
      let firstDiff: number | null = null;
      const minLen = Math.min(bytesA.length, bytesB.length);
      for (let i = 0; i < minLen; i++) {
        if (bytesA[i] !== bytesB[i]) {
          firstDiff = i;
          break;
        }
      }
      if (firstDiff === null && bytesA.length !== bytesB.length) firstDiff = minLen;
      if (active) setResult({ identical: hashA === hashB && bytesA.length === bytesB.length, hashA, hashB, firstDiffOffset: firstDiff });
    };
    void compare();
    return () => {
      active = false;
    };
  }, [fileA, fileB]);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <ToolFileDrop label={fileA ? `File A: ${fileA.name}` : 'Drop File A'} hint={fileA ? formatBytes(fileA.size) : 'First file'} onFiles={(f) => setFileA(f[0] ?? null)} />
        <ToolFileDrop label={fileB ? `File B: ${fileB.name}` : 'Drop File B'} hint={fileB ? formatBytes(fileB.size) : 'Second file'} onFiles={(f) => setFileB(f[0] ?? null)} />
      </div>

      {result && fileA && fileB && (
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          <div className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-bold ${result.identical ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300' : 'bg-rose-500/15 text-rose-600 dark:text-rose-300'}`}>
            {result.identical ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
            {result.identical
              ? 'Files are 100% byte-for-byte identical'
              : `Files differ (first mismatch at byte offset ${result.firstDiffOffset?.toLocaleString() ?? 0})`}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 font-mono text-xs">
            <div className="glass-panel rounded p-3">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">File A ({formatBytes(fileA.size)})</div>
              <div className="mt-1 break-all">{result.hashA}</div>
            </div>
            <div className="glass-panel rounded p-3">
              <div className="text-[10px] uppercase text-[var(--text-muted)]">File B ({formatBytes(fileB.size)})</div>
              <div className="mt-1 break-all">{result.hashB}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. ARCHIVE BROWSER (NO EXTRACTION) ---------------- */
export const ArchiveBrowserTool: React.FC<{ onRecordFile: (f: File) => void }> = ({ onRecordFile }) => {
  const [archiveName, setArchiveName] = useState('');
  const [entries, setEntries] = useState<{ name: string; dir: boolean; uncompressed: number; compressed: number; entry: JSZip.JSZipObject }[]>([]);
  const [search, setSearch] = useState('');
  const [preview, setPreview] = useState<{ name: string; text?: string; imgUrl?: string } | null>(null);

  const openZip = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    onRecordFile(f);
    setArchiveName(f.name);
    setPreview(null);
    const zip = await JSZip.loadAsync(await f.arrayBuffer());
    const list: typeof entries = [];
    zip.forEach((path, entry) => {
      // @ts-expect-error internal _data provides sizes
      const uncompressed = (entry._data?.uncompressedSize as number | undefined) ?? 0;
      // @ts-expect-error internal _data provides sizes
      const compressed = (entry._data?.compressedSize as number | undefined) ?? 0;
      list.push({ name: path, dir: entry.dir, uncompressed, compressed, entry });
    });
    setEntries(list);
  };

  const inspectEntry = async (item: (typeof entries)[number]) => {
    if (item.dir) return;
    const ext = item.name.split('.').pop()?.toLowerCase() ?? '';
    if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(ext)) {
      const blob = await item.entry.async('blob');
      setPreview({ name: item.name, imgUrl: URL.createObjectURL(blob) });
    } else if (item.uncompressed <= 512 * 1024) {
      const text = await item.entry.async('string');
      setPreview({ name: item.name, text });
    } else {
      setPreview({ name: item.name, text: '(File > 512 KB — preview skipped)' });
    }
  };

  const filtered = entries.filter((e) => e.name.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <ToolFileDrop accept=".zip,application/zip" label="Drop a .zip archive to browse contents" hint="Inspect directory structure and preview entries without extracting" onFiles={(f) => void openZip(f)} />
      {entries.length > 0 && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold">{archiveName} · {entries.length} entries</span>
            <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter entries..." className="glass-recessed rounded-md px-3 py-1.5 text-xs" />
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
            <div className="lg:col-span-7 glass-recessed rounded-lg divide-y divide-[var(--hairline)] max-h-80 overflow-y-auto font-mono text-xs">
              {filtered.map((item) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => void inspectEntry(item)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span className="truncate">{item.dir ? `📁 ${item.name}` : item.name}</span>
                  {!item.dir && <span className="shrink-0 text-[var(--text-muted)]">{formatBytes(item.uncompressed)}</span>}
                </button>
              ))}
            </div>
            <div className="lg:col-span-5 glass-recessed rounded-lg p-3.5 max-h-80 overflow-auto">
              {preview ? (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase text-[var(--accent)] truncate">{preview.name}</div>
                  {preview.imgUrl && <img src={preview.imgUrl} alt={preview.name} className="max-h-60 rounded" />}
                  {preview.text !== undefined && <pre className="font-mono text-[11px] whitespace-pre-wrap break-all">{preview.text}</pre>}
                </div>
              ) : (
                <div className="text-xs text-[var(--text-muted)]">Click any file on the left to preview its contents.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. ENCRYPT & DECRYPT FILE (AES-256-GCM) ---------------- */
async function deriveFileAesKey(password: string, salt: Uint8Array) {
  const mat = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    mat,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export const FileCryptoTool: React.FC<{ mode: 'encrypt' | 'decrypt'; onRecordFile: (f: File) => void }> = ({
  mode,
  onRecordFile,
}) => {
  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const run = async () => {
    setError('');
    setStatus('');
    if (!file) { setError('Select a file first.'); return; }
    if (!password) { setError('Enter a password.'); return; }
    try {
      if (mode === 'encrypt') {
        const metaBytes = new TextEncoder().encode(JSON.stringify({ name: file.name, type: file.type || 'application/octet-stream' }));
        const fileBytes = new Uint8Array(await file.arrayBuffer());
        const plain = new Uint8Array(4 + metaBytes.length + fileBytes.length);
        new DataView(plain.buffer).setUint32(0, metaBytes.length);
        plain.set(metaBytes, 4);
        plain.set(fileBytes, 4 + metaBytes.length);

        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveFileAesKey(password, salt);
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain));

        const magic = new TextEncoder().encode('JKF1');
        const out = new Uint8Array(4 + 16 + 12 + cipher.length);
        out.set(magic, 0);
        out.set(salt, 4);
        out.set(iv, 20);
        out.set(cipher, 32);

        downloadBlob(new Blob([out], { type: 'application/octet-stream' }), `${file.name}.enc`);
        setStatus(`Encrypted ${file.name} → ${file.name}.enc`);
      } else {
        const raw = new Uint8Array(await file.arrayBuffer());
        const magic = new TextDecoder().decode(raw.slice(0, 4));
        if (magic !== 'JKF1' || raw.length < 36) throw new Error('Not a valid Jellykit .enc file.');
        const salt = raw.slice(4, 20);
        const iv = raw.slice(20, 32);
        const cipher = raw.slice(32);
        const key = await deriveFileAesKey(password, salt);
        const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, cipher));
        const metaLen = new DataView(plain.buffer).getUint32(0);
        const meta = JSON.parse(new TextDecoder().decode(plain.slice(4, 4 + metaLen))) as { name: string; type: string };
        const data = plain.slice(4 + metaLen);
        downloadBlob(new Blob([data], { type: meta.type }), meta.name);
        setStatus(`Decrypted → ${meta.name} (${formatBytes(data.length)})`);
      }
    } catch {
      setError(mode === 'decrypt' ? 'Decryption failed — wrong password or corrupted .enc file.' : 'Encryption failed.');
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept={mode === 'decrypt' ? '.enc' : undefined}
        label={file ? `Selected: ${file.name} (${formatBytes(file.size)})` : mode === 'encrypt' ? 'Drop any file to lock with AES-256-GCM' : 'Drop a .enc file to decrypt'}
        hint="Encryption & decryption happen 100% locally in your browser"
        onFiles={(f) => {
          if (f[0]) {
            onRecordFile(f[0]);
            setFile(f[0]);
          }
        }}
      />
      <div className="flex flex-wrap gap-2">
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="glass-recessed flex-1 min-w-[200px] rounded-md px-3.5 py-2 text-xs font-mono"
        />
        <button type="button" onClick={() => void run()} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
          {mode === 'encrypt' ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
          {mode === 'encrypt' ? 'Encrypt & Download .enc' : 'Decrypt & Download'}
        </button>
      </div>
      {error && <div className="text-xs font-mono text-rose-500">{error}</div>}
      {status && <div className="text-xs font-mono text-[var(--led-green)] font-semibold">{status}</div>}
    </div>
  );
};
