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
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const files = Array.from(e.dataTransfer.files);
        if (files.length > 0) onFiles(files);
      }}
      onClick={() => inputRef.current?.click()}
      className={`glass-recessed rounded-lg border border-dashed p-7 text-center cursor-pointer transition ${
        dragging
          ? 'border-[var(--accent)]'
          : 'border-[var(--border-strong)] hover:border-[var(--text-secondary)]'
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
      <div className="mx-auto mb-2.5 flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-plate)] border border-[var(--border-plate)] text-[var(--text-secondary)]">
        <Upload className="h-4 w-4" />
      </div>
      <div className="text-sm font-semibold text-[var(--text-primary)]">{label}</div>
      <div className="mt-1 text-xs text-[var(--text-muted)]">{hint}</div>
    </div>
  );
};
