import React, { useState, useRef } from 'react';
import { Upload, ClipboardPaste, ArrowRight } from 'lucide-react';
import type { DroppedPayload } from '../types/jellykit';

interface UniversalDropProps {
  onDetectAndLaunch: (toolId: string, payload: DroppedPayload) => void;
}

interface DetectedMatch {
  toolId: string;
  label: string;
  note: string;
  payload: DroppedPayload;
}

function detectFiles(files: File[]): DetectedMatch {
  const first = files[0];
  const ext = first.name.split('.').pop()?.toLowerCase() ?? '';
  const type = first.type.toLowerCase();

  if (
    files.length > 1 &&
    files.every((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))
  ) {
    return {
      toolId: 'merge-pdf',
      label: 'Merge PDF',
      note: `${files.length} PDFs ready to merge`,
      payload: { files, file: first, detectedNote: `${files.length} PDFs queued` },
    };
  }

  if (
    files.length > 1 &&
    files.every((f) => f.type.startsWith('audio/') || /\.(mp3|wav|flac|ogg|m4a|aac|opus)$/i.test(f.name))
  ) {
    return {
      toolId: 'audio-joiner',
      label: 'Audio Joiner',
      note: `${files.length} audio tracks ready to join`,
      payload: { files, file: first, detectedNote: `${files.length} audio files queued` },
    };
  }

  if (files.length > 1) {
    return {
      toolId: 'zip-creator',
      label: 'ZIP Creator',
      note: `${files.length} files ready to archive`,
      payload: { files, file: first, detectedNote: `${files.length} files queued` },
    };
  }

  if (type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp'].includes(ext)) {
    return {
      toolId: 'photo-editor',
      label: 'Photo Editor',
      note: `Image detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (type === 'application/pdf' || ext === 'pdf') {
    return {
      toolId: 'split-pdf',
      label: 'Split PDF',
      note: `PDF detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (type.startsWith('audio/') || ['mp3', 'wav', 'flac', 'ogg', 'm4a', 'aac', 'opus'].includes(ext)) {
    return {
      toolId: 'audio-inspector',
      label: 'Audio Inspector',
      note: `Audio detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (type.startsWith('video/') || ['mp4', 'webm', 'mov', 'mkv', 'avi', 'm4v', 'ogv'].includes(ext)) {
    return {
      toolId: 'video-inspector',
      label: 'Video Metadata',
      note: `Video detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (ext === 'zip' || type.includes('zip')) {
    return {
      toolId: 'zip-extractor',
      label: 'ZIP Extractor',
      note: `ZIP archive detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (ext === 'json' || type === 'application/json') {
    return {
      toolId: 'json-formatter',
      label: 'JSON Formatter',
      note: `JSON file detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  if (ext === 'csv' || ext === 'tsv' || type === 'text/csv') {
    return {
      toolId: 'csv-studio',
      label: 'CSV Studio',
      note: `Tabular data detected (${first.name})`,
      payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
    };
  }

  return {
    toolId: 'zip-creator',
    label: 'ZIP Creator',
    note: `Ready to archive ${first.name}`,
    payload: { file: first, files, detectedNote: `Loaded ${first.name}` },
  };
}

function detectText(text: string): DetectedMatch {
  const trimmed = text.trim();

  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return {
        toolId: 'json-formatter',
        label: 'JSON Formatter',
        note: 'Valid JSON detected',
        payload: { text: trimmed, detectedNote: 'Pasted JSON' },
      };
    } catch {
      // fall through
    }
  }

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return {
      toolId: 'color-picker',
      label: 'Color & Gradient Studio',
      note: `HEX color ${trimmed}`,
      payload: { text: trimmed, detectedNote: `Color ${trimmed}` },
    };
  }

  if (/^\d{10,13}$/.test(trimmed)) {
    return {
      toolId: 'timestamp-converter',
      label: 'Timestamp Converter',
      note: `Unix timestamp ${trimmed}`,
      payload: { text: trimmed, detectedNote: `Timestamp ${trimmed}` },
    };
  }

  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    return {
      toolId: 'qr-generator',
      label: 'QR Code Generator',
      note: 'URL detected',
      payload: { text: trimmed, detectedNote: 'URL detected' },
    };
  }

  const lines = trimmed.split(/\r?\n/);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return {
      toolId: 'csv-studio',
      label: 'CSV Studio',
      note: 'CSV rows detected',
      payload: { text: trimmed, detectedNote: 'CSV pasted' },
    };
  }

  return {
    toolId: 'word-counter',
    label: 'Word Counter',
    note: `Text (${trimmed.length} chars)`,
    payload: { text, detectedNote: 'Pasted text' },
  };
}

export const UniversalDrop: React.FC<UniversalDropProps> = ({ onDetectAndLaunch }) => {
  const [dragging, setDragging] = useState(false);
  const [lastMatch, setLastMatch] = useState<DetectedMatch | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const match = detectFiles(files);
    setLastMatch(match);
    setPasteError(null);
    onDetectAndLaunch(match.toolId, match.payload);
  };

  const handlePasteAction = async () => {
    setPasteError(null);
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text.trim()) {
          const match = detectText(text);
          setLastMatch(match);
          onDetectAndLaunch(match.toolId, match.payload);
          return;
        }
      }
      setPasteError('Clipboard is empty — press Ctrl+V here or drop a file.');
    } catch {
      setPasteError('Click this bay and press Ctrl+V directly to paste.');
    }
  };

  const handlePasteEvent = (e: React.ClipboardEvent) => {
    if (e.clipboardData.files.length > 0) {
      e.preventDefault();
      handleFiles(e.clipboardData.files);
      return;
    }
    const text = e.clipboardData.getData('text');
    if (text.trim()) {
      e.preventDefault();
      const match = detectText(text);
      setLastMatch(match);
      setPasteError(null);
      onDetectAndLaunch(match.toolId, match.payload);
    }
  };

  return (
    <div
      tabIndex={0}
      onPaste={handlePasteEvent}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`glass-panel rounded-lg p-5 flex flex-col justify-between gap-4 outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
        dragging ? 'border-[var(--accent)]' : ''
      }`}
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
          <span>Input Bay · 01</span>
          <span>Offline / Zero Upload</span>
        </div>

        <div
          onClick={() => fileInputRef.current?.click()}
          className={`glass-recessed rounded-md border border-dashed px-5 py-7 text-center cursor-pointer transition ${
            dragging
              ? 'border-[var(--accent)]'
              : 'border-[var(--border-strong)] hover:border-[var(--text-secondary)]'
          }`}
        >
          <Upload className="mx-auto h-5 w-5 text-[var(--text-muted)] mb-2" />
          <div className="text-sm font-semibold text-[var(--text-primary)]">
            Drop anything
          </div>
          <p className="mt-1 text-xs text-[var(--text-muted)]">
            Images, PDFs, ZIPs, CSV, JSON, URLs, or text — routes automatically.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={fileInputRef}
          id="universal-drop-input"
          name="universal-drop-input"
          type="file"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="hw-primary rounded-md px-3.5 py-2 text-xs font-semibold"
        >
          Choose file
        </button>
        <button
          type="button"
          onClick={handlePasteAction}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <ClipboardPaste className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Paste Ctrl+V</span>
        </button>
      </div>

      {pasteError && (
        <p className="text-xs text-[var(--accent)] font-medium">{pasteError}</p>
      )}

      {lastMatch && (
        <div className="flex items-center justify-between rounded-md border border-[var(--border-plate)] bg-[var(--surface-well)] px-3 py-2 text-xs">
          <span className="text-[var(--text-secondary)] font-mono text-[11px]">
            {lastMatch.note}
          </span>
          <button
            type="button"
            onClick={() => onDetectAndLaunch(lastMatch.toolId, lastMatch.payload)}
            className="inline-flex items-center gap-1 font-semibold text-[var(--accent)] hover:underline"
          >
            <span>Open {lastMatch.label}</span>
            <ArrowRight className="h-3 w-3" />
          </button>
        </div>
      )}
    </div>
  );
};
