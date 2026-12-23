import React, { useRef, useState } from 'react';
import { Upload } from 'lucide-react';

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality?: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode image canvas'));
      },
      mimeType,
      quality
    );
  });
}

async function collectFilesFromDataTransfer(dt: DataTransfer): Promise<File[]> {
  const items = Array.from(dt.items ?? []);
  const entries = items
    .map((item) => item.webkitGetAsEntry())
    .filter((entry): entry is FileSystemEntry => entry !== null);

  if (entries.length === 0 || !entries.some((e) => e.isDirectory)) {
    return Array.from(dt.files);
  }

  const walk = async (entry: FileSystemEntry): Promise<File[]> => {
    if (entry.isFile) {
      return new Promise((resolve) => {
        (entry as FileSystemFileEntry).file((file) => {
          const cleanPath = entry.fullPath.replace(/^\/+/, '');
          if (cleanPath && !file.webkitRelativePath) {
            try {
              Object.defineProperty(file, 'webkitRelativePath', {
                value: cleanPath,
                configurable: true,
              });
            } catch {
              // ignore non-configurable environments
            }
          }
          resolve([file]);
        });
      });
    }
    if (entry.isDirectory) {
      const reader = (entry as FileSystemDirectoryEntry).createReader();
      const allEntries: FileSystemEntry[] = [];
      while (true) {
        const batch = await new Promise<FileSystemEntry[]>((resolve) => reader.readEntries(resolve));
        if (batch.length === 0) break;
        allEntries.push(...batch);
      }
      const nested = await Promise.all(allEntries.map(walk));
      return nested.flat();
    }
    return [];
  };

  const results = await Promise.all(entries.map(walk));
  return results.flat();
}

export const ToolFileDrop: React.FC<{
  accept?: string;
  multiple?: boolean;
  label: string;
  hint: string;
  onFiles: (files: File[]) => void;
}> = ({ accept, multiple = false, label, hint, onFiles }) => {
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={async (e) => {
        e.preventDefault();
        setDragging(false);
        const files = multiple
          ? await collectFilesFromDataTransfer(e.dataTransfer)
          : Array.from(e.dataTransfer.files);
        if (files.length > 0) onFiles(files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`cat-dropzone rounded-[14px] border bg-[var(--surface-2)] py-10 sm:py-14 px-6 text-center cursor-pointer transition space-y-4 ${
        dragging
          ? 'border-[var(--ink)] ring-2 ring-[var(--cat-soft)] scale-[1.005]'
          : 'border-[var(--edge-strong)] hover:border-[var(--ink-2)]'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          if (files.length > 0) onFiles(files);
          e.target.value = '';
        }}
      />
      <div className="mx-auto flex h-12 w-12 -rotate-3 items-center justify-center rounded-[12px] bg-[var(--surface)] border border-[var(--edge)] shadow-[var(--sh)] text-[var(--ink)]">
        <Upload className="h-5 w-5" />
      </div>
      <div className="space-y-1.5 max-w-lg mx-auto">
        <div className="text-[22px] sm:text-[26px] font-bold leading-tight tracking-[-0.025em] text-[var(--ink)]">
          {label}
        </div>
        <div className="text-[13px] text-[var(--ink-2)]">{hint}</div>
      </div>
      <div className="pt-1 flex flex-col items-center gap-3">
        <span className="hw-primary inline-flex items-center rounded-[10px] px-5 py-2.5 text-[14px] font-extrabold">
          {multiple ? 'Choose files' : 'Choose file'}
        </span>
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-2)]">
          <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
          <span>Your files stay on this device</span>
        </span>
      </div>
    </div>
  );
};
