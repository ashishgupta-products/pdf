import React, { useState, useRef } from 'react';
import {
  UploadCloud,
  ArrowRight,
  Image as ImageIcon,
  FileText,
  Music,
  Code2,
  Archive,
  ClipboardPaste,
  X,
} from 'lucide-react';
import type { DroppedPayload } from '../types/jellykit';
import { useI18n } from '../i18n/I18nContext';
import { DropActionModal, type StagedDropContext } from './DropActionModal';

interface UniversalDropProps {
  onDetectAndLaunch: (toolId: string, payload: DroppedPayload) => void;
}

const TEXT_READABLE_EXTS = new Set([
  'json',
  'csv',
  'tsv',
  'txt',
  'md',
  'markdown',
  'html',
  'htm',
  'xml',
  'svg',
  'yaml',
  'yml',
  'sql',
  'log',
  'js',
  'jsx',
  'ts',
  'tsx',
  'css',
  'env',
  'ini',
  'toml',
]);

async function buildFileContext(files: File[]): Promise<StagedDropContext> {
  const first = files[0];
  const ext = first.name.split('.').pop()?.toLowerCase() ?? '';
  const type = first.type.toLowerCase();
  const isMulti = files.length > 1;
  const title = isMulti ? `${files.length} files (${first.name}, ...)` : first.name;

  let textContent: string | undefined;
  if (
    !isMulti &&
    first.size <= 5 * 1024 * 1024 &&
    (TEXT_READABLE_EXTS.has(ext) || type.startsWith('text/'))
  ) {
    try {
      textContent = await first.text();
    } catch {
      // ignore read failure
    }
  }

  const basePayload: DroppedPayload = {
    files,
    file: first,
    ...(textContent !== undefined ? { text: textContent } : {}),
    detectedNote: isMulti ? `${files.length} files loaded` : `Loaded ${first.name}`,
  };

  const allPdfs = files.every(
    (f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf')
  );
  if (allPdfs) {
    return {
      title,
      subtitle: isMulti ? 'Multiple PDF documents' : 'PDF document',
      kindBadge: isMulti ? `${files.length} PDFs` : 'PDF',
      payload: basePayload,
      matchingTags: ['PDF'],
      boostedIds: isMulti
        ? ['merge-pdf', 'pdf-alternate-mix', 'pdf-compare', 'zip-creator']
        : ['split-pdf', 'compress-pdf', 'pdf-to-images', 'merge-pdf'],
    };
  }

  const allSvgs = files.every(
    (f) => f.type === 'image/svg+xml' || f.name.toLowerCase().endsWith('.svg')
  );
  if (allSvgs) {
    return {
      title,
      subtitle: 'Scalable Vector Graphic',
      kindBadge: isMulti ? `${files.length} SVGs` : 'SVG',
      payload: basePayload,
      matchingTags: ['SVG', 'Image'],
      boostedIds: ['svg-to-png', 'photo-editor', 'image-converter', 'image-compressor'],
      boostKeywords: ['svg'],
    };
  }

  const allImages = files.every(
    (f) =>
      f.type.startsWith('image/') ||
      /\.(png|jpg|jpeg|webp|gif|bmp|avif|ico|tiff?)$/i.test(f.name)
  );
  if (allImages) {
    return {
      title,
      subtitle: isMulti ? 'Multiple images' : 'Image file',
      kindBadge: isMulti ? `${files.length} Images` : 'Image',
      payload: basePayload,
      matchingTags: ['Image'],
      boostedIds: isMulti
        ? ['images-to-pdf', 'batch-compress', 'batch-convert', 'batch-resize', 'image-combine', 'contact-sheet', 'zip-creator']
        : ['photo-editor', 'image-compressor', 'image-resize', 'image-crop', 'image-converter', 'images-to-pdf', 'remove-metadata'],
    };
  }

  const allAudio = files.every(
    (f) =>
      f.type.startsWith('audio/') ||
      /\.(mp3|wav|flac|ogg|m4a|aac|opus|wma)$/i.test(f.name)
  );
  if (allAudio) {
    return {
      title,
      subtitle: isMulti ? 'Multiple audio tracks' : 'Audio file',
      kindBadge: isMulti ? `${files.length} Audio` : 'Audio',
      payload: basePayload,
      matchingTags: ['Audio'],
      boostedIds: isMulti
        ? ['audio-joiner', 'audio-inspector', 'zip-creator']
        : ['audio-inspector', 'audio-trimmer', 'audio-converter', 'audio-joiner'],
      boostKeywords: ['audio'],
    };
  }

  const allVideo = files.every(
    (f) =>
      f.type.startsWith('video/') ||
      /\.(mp4|webm|mov|mkv|avi|m4v|ogv)$/i.test(f.name)
  );
  if (allVideo) {
    return {
      title,
      subtitle: isMulti ? 'Multiple video files' : 'Video file',
      kindBadge: isMulti ? `${files.length} Videos` : 'Video',
      payload: basePayload,
      matchingTags: ['Video'],
      boostedIds: ['video-inspector', 'video-trimmer', 'video-to-gif', 'zip-creator'],
      boostKeywords: ['video'],
    };
  }

  if (!isMulti && (ext === 'zip' || type.includes('zip'))) {
    return {
      title,
      subtitle: 'Compressed archive',
      kindBadge: 'ZIP',
      payload: basePayload,
      matchingTags: ['ZIP archive'],
      boostedIds: ['zip-extractor', 'hash-generator'],
      boostKeywords: ['zip', 'archive'],
    };
  }

  if (!isMulti && (ext === 'json' || type === 'application/json')) {
    return {
      title,
      subtitle: 'JSON data file',
      kindBadge: 'JSON',
      payload: basePayload,
      matchingTags: ['JSON', 'Text'],
      boostedIds: ['json-formatter', 'json-studio', 'json-validator', 'json-diff'],
      boostKeywords: ['json'],
    };
  }

  if (!isMulti && (ext === 'csv' || ext === 'tsv' || type === 'text/csv')) {
    return {
      title,
      subtitle: 'Tabular spreadsheet data',
      kindBadge: ext.toUpperCase() || 'CSV',
      payload: basePayload,
      matchingTags: ['CSV', 'Text'],
      boostedIds: ['csv-studio', 'csv-chart', 'json-formatter'],
      boostKeywords: ['csv', 'tsv'],
    };
  }

  if (!isMulti && (ext === 'md' || ext === 'markdown')) {
    return {
      title,
      subtitle: 'Markdown document',
      kindBadge: 'Markdown',
      payload: basePayload,
      matchingTags: ['Markdown', 'Text'],
      boostedIds: ['markdown-to-pdf', 'word-counter'],
      boostKeywords: ['markdown'],
    };
  }

  if (!isMulti && (ext === 'html' || ext === 'htm' || type === 'text/html')) {
    return {
      title,
      subtitle: 'HTML file',
      kindBadge: 'HTML',
      payload: basePayload,
      matchingTags: ['HTML', 'Text'],
      boostedIds: ['html-to-pdf', 'word-counter'],
      boostKeywords: ['html'],
    };
  }

  if (!isMulti && (ext === 'yaml' || ext === 'yml')) {
    return {
      title,
      subtitle: 'YAML configuration',
      kindBadge: 'YAML',
      payload: basePayload,
      matchingTags: ['YAML', 'JSON', 'Text'],
      boostedIds: ['yaml-json'],
      boostKeywords: ['yaml'],
    };
  }

  if (!isMulti && ext === 'xml') {
    return {
      title,
      subtitle: 'XML document',
      kindBadge: 'XML',
      payload: basePayload,
      matchingTags: ['XML', 'Text'],
      boostedIds: ['word-counter'],
      boostKeywords: ['xml'],
    };
  }

  if (!isMulti && ext === 'sql') {
    return {
      title,
      subtitle: 'SQL query / dump',
      kindBadge: 'SQL',
      payload: basePayload,
      matchingTags: ['SQL', 'Text'],
      boostedIds: ['word-counter'],
      boostKeywords: ['sql'],
    };
  }

  if (!isMulti && ['ttf', 'otf', 'woff', 'woff2'].includes(ext)) {
    return {
      title,
      subtitle: 'Font file',
      kindBadge: ext.toUpperCase(),
      payload: basePayload,
      matchingTags: ['Font'],
      boostedIds: ['zip-creator', 'hash-generator'],
      boostKeywords: ['font'],
    };
  }

  if (!isMulti && (textContent !== undefined || type.startsWith('text/'))) {
    return {
      title,
      subtitle: 'Text / code file',
      kindBadge: ext ? ext.toUpperCase() : 'Text',
      payload: basePayload,
      matchingTags: ['Text'],
      boostedIds: ['word-counter', 'txt-to-pdf', 'diff-checker', 'base64', 'hash-generator', 'zip-creator'],
    };
  }

  if (isMulti) {
    const tags = new Set<string>(['ZIP archive']);
    if (files.some((f) => f.type.startsWith('image/'))) tags.add('Image');
    if (files.some((f) => f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'))) tags.add('PDF');
    if (files.some((f) => f.type.startsWith('audio/'))) tags.add('Audio');
    return {
      title,
      subtitle: 'Mixed files',
      kindBadge: `${files.length} files`,
      payload: basePayload,
      matchingTags: Array.from(tags),
      boostedIds: ['zip-creator', 'merge-pdf', 'images-to-pdf', 'hash-generator'],
    };
  }

  return {
    title,
    subtitle: ext ? `.${ext} file` : 'Any file',
    kindBadge: ext ? ext.toUpperCase() : 'File',
    payload: basePayload,
    matchingTags: ['ZIP archive'],
    boostedIds: ['zip-creator', 'hash-generator', 'base64'],
    boostKeywords: ['file', 'hash', 'hex', 'archive'],
  };
}

function buildTextContext(text: string): StagedDropContext {
  const trimmed = text.trim();
  const preview = trimmed.length > 64 ? `${trimmed.slice(0, 64)}…` : trimmed;

  if (
    (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
    (trimmed.startsWith('[') && trimmed.endsWith(']'))
  ) {
    try {
      JSON.parse(trimmed);
      return {
        title: preview,
        subtitle: `${trimmed.length} chars`,
        kindBadge: 'JSON',
        payload: { text: trimmed, detectedNote: 'Pasted JSON' },
        matchingTags: ['JSON', 'Text'],
        boostedIds: ['json-formatter', 'json-studio', 'json-validator', 'json-to-typescript'],
        boostKeywords: ['json'],
      };
    } catch {
      // fall through
    }
  }

  if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(trimmed)) {
    return {
      title: trimmed,
      subtitle: 'HEX color code',
      kindBadge: 'Color',
      payload: { text: trimmed, detectedNote: `Color ${trimmed}` },
      matchingTags: ['Text'],
      boostedIds: ['color-picker', 'contrast-checker'],
      boostKeywords: ['color', 'hex'],
    };
  }

  if (/^\d{10,13}$/.test(trimmed)) {
    return {
      title: trimmed,
      subtitle: 'Unix timestamp',
      kindBadge: 'Timestamp',
      payload: { text: trimmed, detectedNote: `Timestamp ${trimmed}` },
      matchingTags: ['Text'],
      boostedIds: ['timestamp-converter', 'hash-generator'],
      boostKeywords: ['timestamp', 'date'],
    };
  }

  if (/^https?:\/\/\S+$/i.test(trimmed)) {
    return {
      title: preview,
      subtitle: 'Web link / URL',
      kindBadge: 'URL',
      payload: { text: trimmed, detectedNote: 'URL detected' },
      matchingTags: ['Text'],
      boostedIds: ['qr-generator', 'base64', 'hash-generator'],
      boostKeywords: ['url', 'qr', 'link'],
    };
  }

  const lines = trimmed.split(/\r?\n/);
  if (lines.length >= 2 && lines[0].includes(',') && lines[1].includes(',')) {
    return {
      title: `${lines.length} rows pasted`,
      subtitle: preview,
      kindBadge: 'CSV',
      payload: { text: trimmed, detectedNote: 'CSV pasted' },
      matchingTags: ['CSV', 'Text'],
      boostedIds: ['csv-studio', 'csv-chart', 'csv-to-sql'],
      boostKeywords: ['csv'],
    };
  }

  return {
    title: preview,
    subtitle: `${trimmed.length} chars`,
    kindBadge: 'Text',
    payload: { text, detectedNote: 'Pasted text' },
    matchingTags: ['Text', 'Markdown', 'JSON', 'HTML'],
    boostedIds: ['word-counter', 'base64', 'hash-generator', 'regex-tester', 'qr-generator', 'txt-to-pdf'],
  };
}

const SUPPORTED_HINTS = [
  { icon: ImageIcon, key: 'drop.chip.images' as const },
  { icon: FileText, key: 'drop.chip.pdfs' as const },
  { icon: Music, key: 'drop.chip.media' as const },
  { icon: Code2, key: 'drop.chip.data' as const },
  { icon: Archive, key: 'drop.chip.zip' as const },
];

export const UniversalDrop: React.FC<UniversalDropProps> = ({ onDetectAndLaunch }) => {
  const { t } = useI18n();
  const [dragging, setDragging] = useState(false);
  const [staged, setStaged] = useState<StagedDropContext | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const context = await buildFileContext(files);
    setStaged(context);
    setPasteError(null);
    setPickerOpen(true);
  };

  const handlePasteAction = async () => {
    setPasteError(null);
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text.trim()) {
          const context = buildTextContext(text);
          setStaged(context);
          setPickerOpen(true);
          return;
        }
      }
      setPasteError(t('drop.pasteEmpty'));
    } catch {
      setPasteError(t('drop.pasteHint'));
    }
  };

  const handlePasteEvent = (e: React.ClipboardEvent) => {
    if (e.clipboardData.files.length > 0) {
      e.preventDefault();
      void handleFiles(e.clipboardData.files);
      return;
    }
    const text = e.clipboardData.getData('text');
    if (text.trim()) {
      e.preventDefault();
      const context = buildTextContext(text);
      setStaged(context);
      setPasteError(null);
      setPickerOpen(true);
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
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
          setDragging(false);
        }
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`universal-drop-surface h-full p-4 sm:p-5 flex flex-col justify-between gap-4 outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)] transition ${
        dragging ? 'ring-2 ring-[var(--ink)] scale-[1.005]' : ''
      }`}
    >
      <input
        ref={fileInputRef}
        id="universal-drop-input"
        name="universal-drop-input"
        aria-label="Drop or select any file for local processing"
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* Interactive dashed drop target */}
      <button
        type="button"
        onClick={() => fileInputRef.current?.click()}
        className={`group flex-1 w-full rounded-[11px] border-2 border-dashed px-5 py-6 text-left transition flex flex-col justify-between gap-4 cursor-pointer ${
          dragging
            ? 'border-[var(--ink)] bg-[var(--surface)]'
            : 'border-[var(--edge-strong)] bg-[var(--surface)]/75 hover:bg-[var(--surface)] hover:border-[var(--ink-2)]'
        }`}
      >
        <div className="flex items-start justify-between gap-3 w-full">
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[11px] border border-[var(--edge)] bg-[var(--yellow)] text-[#111110] shadow-[var(--sh-sm)] transition ${
                dragging ? 'scale-105 rotate-0' : '-rotate-3 group-hover:rotate-0'
              }`}
            >
              <UploadCloud className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[22px] sm:text-[26px] font-extrabold leading-tight tracking-[-0.03em] text-[var(--ink)]">
                {dragging ? t('drop.titleDragging') : t('drop.title')}
              </div>
              <p className="text-[13px] text-[var(--ink-2)] mt-0.5">
                {t('drop.subtitle')}
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--edge)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink-2)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--success)]" />
            <span>{t('drop.autoDetect')}</span>
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SUPPORTED_HINTS.map((item) => (
            <span
              key={item.key}
              className="inline-flex items-center gap-1.5 rounded-[7px] border border-[var(--edge)] bg-[var(--paper)] px-2.5 py-1 text-[11.5px] font-semibold text-[var(--ink-2)]"
            >
              <item.icon className="h-3.5 w-3.5 text-[var(--ink-3)]" />
              <span>{t(item.key)}</span>
            </span>
          ))}
        </div>
      </button>

      {/* Action bar */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="hw-primary inline-flex items-center gap-2 rounded-[10px] px-4 py-2 text-[13.5px] font-extrabold"
            >
              <UploadCloud className="h-4 w-4" />
              <span>{t('drop.chooseFiles')}</span>
            </button>
            <button
              type="button"
              onClick={handlePasteAction}
              className="glass-pill inline-flex items-center gap-2 rounded-[10px] px-3.5 py-2 text-[13px] font-bold text-[var(--ink)]"
            >
              <ClipboardPaste className="h-3.5 w-3.5 text-[var(--ink-2)]" />
              <span>{t('drop.paste')}</span>
              <span className="inline-flex items-center gap-0.5">
                <kbd className="kbd-chip">Ctrl</kbd>
                <kbd className="kbd-chip">V</kbd>
              </span>
            </button>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[var(--ink-2)]">
            <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
            <span>{t('drop.localNote')}</span>
          </span>
        </div>

        {pasteError && (
          <p className="text-xs font-semibold text-[var(--accent)]">{pasteError}</p>
        )}

        {staged && (
          <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[var(--edge)] bg-[var(--surface)] px-3 py-2 text-xs shadow-[var(--sh-sm)]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="rounded bg-[var(--yellow)] border border-[var(--edge)] px-1.5 py-0.5 text-[10px] font-bold text-[#111110] shrink-0">
                {staged.kindBadge}
              </span>
              <span className="truncate font-semibold text-[var(--ink)]">{staged.title}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPickerOpen(true)}
                className="inline-flex items-center gap-1 font-bold text-[var(--accent)] hover:underline"
              >
                <span>{t('drop.chooseAction')}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setStaged(null);
                  setPickerOpen(false);
                }}
                aria-label="Clear staged file"
                className="text-[var(--ink-3)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      <DropActionModal
        open={pickerOpen}
        staged={staged}
        onClose={() => setPickerOpen(false)}
        onChangeFile={() => fileInputRef.current?.click()}
        onSelectTool={(toolId, payload) => onDetectAndLaunch(toolId, payload)}
      />
    </div>
  );
};
