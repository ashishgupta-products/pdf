import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { Download, FolderArchive, FolderPlus, Trash2, File as FileIcon } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { formatBytes } from '../data/catalog';
import { pluralize } from '../utils/format';
import type { DroppedPayload } from '../types/jellykit';

function getArchivePath(file: File): string {
  const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath;
  return rel && rel.trim().length > 0 ? rel : file.name;
}

export const ZipCreatorTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [archiveName, setArchiveName] = useState('jellykit-archive.zip');
  const [busy, setBusy] = useState(false);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const addFiles = (incoming: File[]) => {
    incoming.forEach(onRecordFile);
    setFiles((prev) => [...prev, ...incoming]);
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) {
      addFiles(initialPayload.files);
    } else if (initialPayload?.file) {
      addFiles([initialPayload.file]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const handleBuildZip = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const f of files) {
        zip.file(getArchivePath(f), await f.arrayBuffer());
      }
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const cleanName = archiveName.trim().endsWith('.zip')
        ? archiveName.trim()
        : `${archiveName.trim() || 'archive'}.zip`;
      downloadBlob(blob, cleanName);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <ToolFileDrop
        multiple
        label="Drop files or folders to bundle into a .zip archive"
        hint="Any file type or nested folder · Compressed in browser memory via JSZip"
        onFiles={addFiles}
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <input
          ref={folderInputRef}
          type="file"
          multiple
          className="hidden"
          {...({ webkitdirectory: '', directory: '' } as React.InputHTMLAttributes<HTMLInputElement>)}
          onChange={(e) => {
            const incoming = Array.from(e.target.files ?? []);
            if (incoming.length > 0) addFiles(incoming);
            e.target.value = '';
          }}
        />
        <button
          type="button"
          onClick={() => folderInputRef.current?.click()}
          className="glass-pill inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
        >
          <FolderPlus className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Add Folder (Preserve Subfolders)</span>
        </button>
        {files.length > 0 && (
          <span className="font-mono text-[11px] text-[var(--text-muted)]">
            {pluralize(files.length, 'file')} queued
          </span>
        )}
      </div>

      {files.length > 0 && (
        <div className="glass-recessed rounded-lg p-5 space-y-4">
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {files.map((f, idx) => {
              const displayPath = getArchivePath(f);
              return (
                <div
                  key={`${displayPath}-${idx}`}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white/55 dark:bg-white/6 px-3.5 py-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileIcon className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="truncate text-xs font-semibold text-[var(--text-primary)]" title={displayPath}>
                      {displayPath}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatBytes(f.size)}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-rose-500 hover:opacity-80"
                      aria-label="Remove file"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={archiveName}
              onChange={(e) => setArchiveName(e.target.value)}
              placeholder="archive.zip"
              className="glass-pill flex-1 min-w-[180px] rounded-2xl px-3.5 py-2 text-xs font-semibold bg-transparent focus:outline-none"
            />
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleBuildZip()}
              className="hw-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              {busy ? 'Compressing...' : `Create ZIP (${files.length} files)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

interface ZipEntryMeta {
  name: string;
  dir: boolean;
  size: number;
  entry: JSZip.JSZipObject;
}

export const ZipExtractorTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [archiveFile, setArchiveFile] = useState<File | null>(null);
  const [entries, setEntries] = useState<ZipEntryMeta[]>([]);
  const [error, setError] = useState<string | null>(null);

  const openZip = async (f: File) => {
    onRecordFile(f);
    setArchiveFile(f);
    setError(null);
    try {
      const zip = await JSZip.loadAsync(await f.arrayBuffer());
      const list: ZipEntryMeta[] = [];
      zip.forEach((relativePath, entry) => {
        if (!entry.dir) {
          // @ts-expect-error internal _data property provides uncompressed size if present
          const size = (entry._data?.uncompressedSize as number | undefined) ?? 0;
          list.push({ name: relativePath, dir: entry.dir, size, entry });
        }
      });
      setEntries(list);
    } catch {
      setError('Could not open ZIP archive.');
      setEntries([]);
    }
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.zip')) {
      void openZip(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  return (
    <div className="space-y-5">
      <ToolFileDrop
        accept=".zip,application/zip"
        label="Drop a .zip archive to inspect & extract"
        hint="Browse files inside and extract any item locally"
        onFiles={(files) => void openZip(files[0])}
      />

      {error && <p className="text-xs text-rose-500 font-medium">{error}</p>}

      {archiveFile && entries.length > 0 && (
        <div className="glass-recessed rounded-lg p-5 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
            <FolderArchive className="h-4 w-4 text-amber-500" />
            <span>
              {archiveFile.name} · {entries.length} files
            </span>
          </div>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {entries.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between gap-3 rounded-2xl bg-white/55 dark:bg-white/6 px-3.5 py-2"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold text-[var(--text-primary)]">
                    {item.name}
                  </div>
                  {item.size > 0 && (
                    <div className="text-[11px] tabular-nums text-[var(--text-muted)]">
                      {formatBytes(item.size)}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const blob = await item.entry.async('blob');
                    const filename = item.name.split('/').pop() || 'extracted-file';
                    downloadBlob(blob, filename);
                  }}
                  className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-300"
                >
                  <Download className="h-3 w-3" />
                  Extract
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
