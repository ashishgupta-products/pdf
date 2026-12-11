import React from 'react';
import {
  Image,
  SlidersHorizontal,
  Camera,
  Minimize2,
  ArrowLeftRight,
  Scaling,
  Crop,
  RotateCw,
  FlipHorizontal,
  Info,
  Eraser,
  EyeOff,
  Grid2x2,
  Layers,
  LayoutGrid,
  Pipette,
  Palette,
  Ruler,
  GitCompare,
  Stamp,
  Wand2,
  Contrast,
  Scan,
  PenTool,
  Eye,
  Monitor,
  Smartphone,
  Laptop,
  Film,
  Sticker,
  Type,
  Terminal,
  FileCode2,
  Video,
  FileText,
  Files,
  Scissors,
  FilePlus2,
  Trash2,
  ArrowUpDown,
  CopyPlus,
  Highlighter,
  Lock,
  Unlock,
  KeyRound,
  ShieldAlert,
  Hash,
  Calendar,
  FileSpreadsheet,
  Presentation,
  Search,
  BookOpen,
  Table2,
  Braces,
  BarChart3,
  Filter,
  Columns3,
  Combine,
  CheckCircle2,
  Sigma,
  FileJson,
  Database,
  Dices,
  Code2,
  FolderArchive,
  Calculator,
  QrCode,
  Clock,
  Receipt,
  Globe,
  Network,
  GitBranch,
  Keyboard,
  Link2,
  Binary,
  Sparkles,
  Mic,
  Volume2,
  VolumeX,
  AudioLines,
} from 'lucide-react';
import type { CategoryId } from '../types/jellykit';
import { CategoryIcon } from './GlassUI';

/**
 * Returns a specific, meaningful icon for a tool based on its ID & category,
 * falling back cleanly to the category icon.
 */
export const ToolIcon: React.FC<{
  toolId: string;
  category: CategoryId;
  className?: string;
}> = ({ toolId, category, className = 'h-4 w-4' }) => {
  switch (toolId) {
    // Images
    case 'photo-editor':
      return <SlidersHorizontal className={className} />;
    case 'screenshot-studio':
    case 'pdf-screenshot':
      return <Camera className={className} />;
    case 'image-compressor':
    case 'compress-pdf':
    case 'batch-compress':
    case 'image-optimizer':
      return <Minimize2 className={className} />;
    case 'image-converter':
    case 'batch-convert':
    case 'jpg-to-png':
    case 'png-to-jpg':
    case 'jpg-to-webp':
    case 'png-to-webp':
    case 'webp-to-jpg':
    case 'webp-to-png':
    case 'avif-to-jpg':
    case 'avif-to-png':
    case 'bmp-to-png':
    case 'gif-to-png':
    case 'svg-to-png':
    case 'yaml-json':
    case 'tsv-to-csv':
    case 'csv-to-tsv':
    case 'csv-delimiter-converter':
    case 'unit-converter':
      return <ArrowLeftRight className={className} />;
    case 'image-resize':
    case 'batch-resize':
    case 'resize-pdf':
      return <Scaling className={className} />;
    case 'image-crop':
    case 'batch-crop':
    case 'rounded-corners':
    case 'circle-crop':
    case 'crop-pdf':
      return <Crop className={className} />;
    case 'image-rotate':
    case 'batch-rotate':
    case 'rotate-pages':
    case 'fix-orientation-pdf':
      return <RotateCw className={className} />;
    case 'image-flip':
      return <FlipHorizontal className={className} />;
    case 'image-metadata':
    case 'pdf-metadata':
    case 'pdf-structure':
    case 'pdf-version':
    case 'pdf-size-analyzer':
      return <Info className={className} />;
    case 'remove-metadata':
    case 'remove-pdf-metadata':
    case 'remove-background':
    case 'remove-white-background':
    case 'green-screen-remover':
      return <Eraser className={className} />;
    case 'image-redact':
    case 'image-pixelate':
    case 'redact-pdf':
      return <EyeOff className={className} />;
    case 'image-split':
    case 'nup-pdf':
      return <Grid2x2 className={className} />;
    case 'image-combine':
    case 'screenshot-stitch-vertical':
    case 'screenshot-stitch-horizontal':
    case 'merge-pdf':
    case 'alternate-mix-pdf':
      return <Combine className={className} />;
    case 'contact-sheet':
    case 'sprite-sheet-generator':
    case 'page-organizer':
    case 'pdf-studio':
      return <LayoutGrid className={className} />;
    case 'color-extractor':
      return <Pipette className={className} />;
    case 'image-palette':
    case 'color-picker':
    case 'pdf-color-space':
      return <Palette className={className} />;
    case 'image-dimensions':
    case 'pdf-page-dimensions':
    case 'margin-pad-pdf':
      return <Ruler className={className} />;
    case 'image-compare':
    case 'compare-pdf':
    case 'json-diff':
      return <GitCompare className={className} />;
    case 'image-watermark':
    case 'watermark-pdf':
      return <Stamp className={className} />;
    case 'stamp-date-pdf':
      return <Calendar className={className} />;
    case 'image-filters':
    case 'image-effects':
    case 'emboss-image':
    case 'halftone-generator':
    case 'vignette-effect':
    case 'film-grain':
    case 'blur-image':
    case 'sharpen-image':
    case 'gamma-correction':
    case 'hue-shift':
    case 'solarize-image':
    case 'mesh-gradient-generator':
    case 'background-generator':
    case 'pattern-generator':
    case 'noise-texture-generator':
      return <Wand2 className={className} />;
    case 'grayscale-image':
    case 'sepia-filter':
    case 'invert-image':
    case 'duotone-generator':
    case 'posterize-image':
    case 'threshold-image':
    case 'colorize-image':
    case 'grayscale-pdf':
    case 'invert-dark-pdf':
      return <Contrast className={className} />;
    case 'edge-detection':
    case 'pixel-art-maker':
      return <Scan className={className} />;
    case 'photo-to-sketch':
    case 'signature-extractor':
    case 'sign-pdf':
    case 'pdf-editor':
      return <PenTool className={className} />;
    case 'image-color-blindness':
    case 'color-blindness-simulator':
    case 'image-viewer':
    case 'pdf-viewer':
      return <Eye className={className} />;
    case 'browser-mockup':
    case 'macos-window-frame':
    case 'windows-window-frame':
      return <Monitor className={className} />;
    case 'phone-mockup':
      return <Smartphone className={className} />;
    case 'laptop-mockup':
      return <Laptop className={className} />;
    case 'gif-maker':
    case 'gif-frames':
      return <Film className={className} />;
    case 'favicon-generator':
    case 'text-favicon':
    case 'image-to-ico':
    case 'app-icon-generator':
    case 'placeholder-image':
      return <Sticker className={className} />;
    case 'meme-generator':
    case 'add-caption':
    case 'add-text-to-image':
    case 'word-counter':
    case 'pdf-word-counter':
    case 'pdf-to-text':
    case 'txt-to-pdf':
    case 'pdf-fonts':
      return <Type className={className} />;
    case 'image-to-ascii':
    case 'regex-tester':
    case 'regex-library':
    case 'regex-escape':
    case 'regex-splitter':
    case 'regex-match-extractor':
    case 'javascript-playground':
      return <Terminal className={className} />;
    case 'diff-checker':
    case 'text-diff':
    case 'markdown-diff':
      return <GitCompare className={className} />;
    case 'encrypt-text':
      return <Lock className={className} />;
    case 'decrypt-text':
      return <Unlock className={className} />;
    case 'text-redactor':
      return <ShieldAlert className={className} />;
    case 'markdown-editor':
    case 'markdown-preview':
    case 'markdown-to-html':
    case 'html-to-markdown':
    case 'markdown-toc':
    case 'markdown-link-extractor':
    case 'markdown-formatter':
      return <FileCode2 className={className} />;
    case 'text-cleaner':
    case 'remove-duplicate-lines':
    case 'remove-empty-lines':
    case 'trim-whitespace':
    case 'remove-extra-spaces':
    case 'strip-html-tags':
    case 'smart-quotes':
      return <Eraser className={className} />;
    case 'sort-lines':
    case 'reverse-lines':
    case 'shuffle-lines':
      return <ArrowUpDown className={className} />;
    case 'find-replace':
    case 'extract-urls':
    case 'extract-emails':
    case 'extract-hashtags':
    case 'extract-mentions':
    case 'extract-numbers':
    case 'extract-phone-numbers':
    case 'duplicate-word-finder':
    case 'repeated-phrase-finder':
      return <Search className={className} />;
    case 'text-analyzer':
    case 'character-counter':
    case 'reading-time':
    case 'sentence-counter':
    case 'paragraph-counter':
    case 'line-counter':
    case 'line-numbers':
    case 'lorem-ipsum':
    case 'case-converter':
      return <Type className={className} />;
    case 'fancy-text-generator':
    case 'bold-text-generator':
    case 'italic-text-generator':
    case 'cursive-text-generator':
    case 'strikethrough-text':
    case 'small-caps-text':
    case 'bubble-text':
    case 'fancy-to-plain-text':
      return <Sparkles className={className} />;
    case 'jwt-decoder':
    case 'jwt-generator':
    case 'totp-generator':
    case 'key-pair-generator':
    case 'ssh-key-generator':
    case 'rsa-key-generator':
    case 'secret-generator':
    case 'chmod-calculator':
      return <KeyRound className={className} />;
    case 'hash-generator':
    case 'file-hash':
    case 'uuid-generator':
    case 'nanoid-generator':
    case 'random-string':
      return <Hash className={className} />;
    case 'base64':
    case 'base64-decode':
    case 'base32-encoder':
    case 'hex-encoder':
    case 'hex-decoder':
    case 'binary-converter':
    case 'ascii-converter':
    case 'octal-converter':
    case 'hex-viewer':
    case 'number-base-converter':
      return <Binary className={className} />;
    case 'url-encoder':
    case 'url-decoder':
    case 'url-parser':
    case 'url-cleaner':
    case 'utm-cleaner':
    case 'query-string-builder':
    case 'query-string-parser':
    case 'utm-builder':
    case 'github-url-parser':
      return <Link2 className={className} />;
    case 'http-client':
    case 'http-status':
    case 'http-headers-reference':
    case 'mime-lookup':
    case 'user-agent':
      return <Globe className={className} />;
    case 'browser-info':
      return <Monitor className={className} />;
    case 'keyboard-tester':
      return <Keyboard className={className} />;
    case 'curl-converter':
    case 'curl-generator':
    case 'fetch-generator':
    case 'axios-generator':
    case 'httpie-generator':
    case 'html-formatter':
    case 'html-minifier':
    case 'css-formatter':
    case 'css-minifier':
    case 'html-playground':
    case 'css-playground':
    case 'xml-formatter':
    case 'xml-validator':
    case 'yaml-formatter':
    case 'html-entities':
    case 'html-decode':
      return <Code2 className={className} />;
    case 'sql-formatter':
    case 'sql-minifier':
    case 'sql-insert-generator':
    case 'sql-in-clause':
      return <Database className={className} />;
    case 'git-commands':
    case 'gitignore-generator':
    case 'conventional-commit':
    case 'git-branch-name':
    case 'semver-calculator':
    case 'semver-parser':
      return <GitBranch className={className} />;
    case 'subnet-calculator':
    case 'cidr-splitter':
    case 'ip-range-to-cidr':
    case 'ipv6-calculator':
    case 'ip-converter':
      return <Network className={className} />;
    case 'cron-helper':
    case 'unix-timestamp':
      return <Clock className={className} />;
    case 'contrast-checker':
      return <Contrast className={className} />;
    case 'gradient-generator':
    case 'palette-generator':
      return <Palette className={className} />;
    case 'css-shadow':
    case 'text-shadow-generator':
    case 'glassmorphism-generator':
    case 'neumorphism-generator':
    case 'neo-brutalism-generator':
      return <Layers className={className} />;
    case 'border-radius':
    case 'css-blob-generator':
    case 'css-button-generator':
    case 'css-noise-generator':
      return <Wand2 className={className} />;
    case 'svg-tools':
      return <Eye className={className} />;
    case 'svg-optimizer':
      return <Minimize2 className={className} />;
    case 'svg-inspector':
      return <Scan className={className} />;
    case 'font-inspector':
    case 'type-scale':
    case 'font-pairing':
      return <Type className={className} />;
    case 'spacing-calculator':
    case 'responsive-font-calculator':
    case 'dpi-calculator':
      return <Ruler className={className} />;
    case 'aspect-ratio':
      return <Scaling className={className} />;
    case 'clamp-generator':
    case 'px-to-rem':
    case 'viewport-calculator':
    case 'grid-calculator':
    case 'golden-ratio':
      return <Ruler className={className} />;
    case 'code-to-image':
    case 'og-image-maker':
    case 'social-image-maker':
    case 'social-image-resizer':
    case 'instagram-post-image':
    case 'instagram-story-image':
    case 'x-post-image':
    case 'x-header-image':
    case 'linkedin-post-image':
    case 'linkedin-banner-image':
    case 'youtube-thumbnail-image':
    case 'youtube-banner-image':
    case 'profile-picture-maker':
      return <Camera className={className} />;
    case 'social-char-counter':
    case 'caption-formatter':
    case 'line-break-formatter':
    case 'hashtag-formatter':
      return <Type className={className} />;
    case 'thread-splitter':
      return <Scissors className={className} />;
    case 'mock-json':
      return <Sparkles className={className} />;
    case 'camel-case':
    case 'pascal-case':
    case 'snake-case':
    case 'kebab-case':
    case 'slug-generator':
    case 'whitespace-visualizer':
    case 'constant-case':
    case 'dot-case':
    case 'path-case':
    case 'lowercase':
    case 'uppercase':
    case 'title-case':
    case 'sentence-case':
    case 'unicode-converter':
    case 'code-point-converter':
    case 'unicode-inspector':
    case 'rot13':
    case 'morse-code':
    case 'ascii-table':
      return <Type className={className} />;
    case 'image-to-base64':
    case 'base64-hash':
    case 'html-to-pdf':
    case 'markdown-to-pdf':
    case 'pdf-to-html':
    case 'pdf-to-markdown':
    case 'latex-editor':
    case 'css-pattern-generator':
      return <FileCode2 className={className} />;
    case 'webcam-photo':
      return <Video className={className} />;

    // PDF
    case 'split-pdf':
    case 'split-half-pdf':
    case 'extract-pages':
    case 'extract-odd-even':
      return <Scissors className={className} />;
    case 'insert-blank-pages':
      return <FilePlus2 className={className} />;
    case 'delete-pages':
    case 'remove-pages-range':
      return <Trash2 className={className} />;
    case 'reorder-pages':
    case 'reverse-pages':
      return <ArrowUpDown className={className} />;
    case 'duplicate-pages':
      return <CopyPlus className={className} />;
    case 'pdf-annotate':
      return <Highlighter className={className} />;
    case 'pdf-protect':
    case 'pdf-change-password':
      return <Lock className={className} />;
    case 'pdf-unlock':
      return <Unlock className={className} />;
    case 'pdf-restrict':
      return <ShieldAlert className={className} />;
    case 'password-generator':
    case 'passphrase-generator':
    case 'token-inspector':
    case 'pin-generator':
      return <KeyRound className={className} />;
    case 'random-hex':
    case 'random-base64':
      return <Binary className={className} />;
    case 'exif-viewer':
    case 'exif-remover':
      return <Info className={className} />;
    case 'page-numbers-pdf':
    case 'bates-numbering-pdf':
    case 'pdf-page-counter':
      return <Hash className={className} />;
    case 'header-footer-pdf':
    case 'booklet-pdf':
      return <BookOpen className={className} />;
    case 'pdf-presentation':
    case 'pptx-to-pdf':
      return <Presentation className={className} />;
    case 'xlsx-to-pdf':
    case 'csv-to-pdf':
      return <FileSpreadsheet className={className} />;
    case 'docx-to-pdf':
    case 'repair-pdf':
    case 'flatten-pdf':
    case 'pdf-form-inspector':
    case 'pdf-attachments':
      return <FileText className={className} />;
    case 'images-to-pdf':
    case 'pdf-to-images':
    case 'pdf-extract-images':
    case 'pdf-to-png':
    case 'pdf-to-jpg':
    case 'pdf-to-webp':
      return <Image className={className} />;
    case 'pdf-search':
      return <Search className={className} />;
    case 'pdf-qr-stamp':
    case 'qr-generator':
      return <QrCode className={className} />;

    // Data
    case 'csv-studio':
    case 'csv-formatter':
    case 'csv-to-json':
    case 'json-to-csv':
      return <Table2 className={className} />;
    case 'csv-analyzer':
    case 'csv-chart':
      return <BarChart3 className={className} />;
    case 'csv-cleaner':
    case 'csv-duplicates':
    case 'csv-missing':
    case 'csv-sort-filter':
      return <Filter className={className} />;
    case 'csv-split-column':
      return <Columns3 className={className} />;
    case 'csv-merge-columns':
      return <Layers className={className} />;
    case 'csv-validator':
    case 'json-validator':
      return <CheckCircle2 className={className} />;
    case 'statistics-calculator':
    case 'standard-deviation':
    case 'percentile-calculator':
      return <Sigma className={className} />;
    case 'json-studio':
    case 'json-formatter':
    case 'json-minifier':
    case 'json-viewer':
    case 'json-sort-keys':
    case 'json-flatten':
    case 'json-unflatten':
    case 'json-escape':
    case 'json-unescape':
    case 'json-path':
      return <Braces className={className} />;
    case 'json-schema':
    case 'pdf-to-json':
      return <FileJson className={className} />;
    case 'json-to-typescript':
      return <Code2 className={className} />;
    case 'csv-to-sql':
    case 'json-to-sql':
      return <Database className={className} />;
    case 'mock-data-generator':
    case 'mock-csv':
      return <Dices className={className} />;

    // Files / Utilities / Business
    case 'zip-creator':
    case 'zip-extractor':
    case 'zip-browser':
      return <FolderArchive className={className} />;
    case 'file-inspector':
    case 'file-type-detector':
      return <Scan className={className} />;
    case 'file-size-analyzer':
    case 'folder-inspector':
      return <BarChart3 className={className} />;
    case 'batch-rename':
    case 'duplicate-files':
      return <Files className={className} />;
    case 'file-compare':
      return <GitCompare className={className} />;
    case 'encrypt-file':
      return <Lock className={className} />;
    case 'decrypt-file':
      return <Unlock className={className} />;
    case 'timestamp-converter':
      return <Clock className={className} />;
    case 'invoice-generator':
    case 'receipt-generator':
    case 'quote-generator':
    case 'bill-generator':
    case 'expense-report':
    case 'packing-slip':
    case 'invoice-hours':
    case 'purchase-order':
    case 'proforma-invoice':
    case 'credit-note':
      return <Receipt className={className} />;
    case 'profit-margin':
    case 'markup-calculator':
    case 'break-even-calculator':
    case 'revenue-calculator':
    case 'commission-calculator':
    case 'roas-calculator':
    case 'conversion-rate':
    case 'ctr-calculator':
    case 'cpm-calculator':
    case 'cpc-calculator':
      return <BarChart3 className={className} />;
    case 'scientific-calculator':
    case 'scientific-calculator-pro':
    case 'compound-interest':
    case 'cagr-calculator':
    case 'loan-calculator':
    case 'emi-calculator':
    case 'mortgage-calculator':
    case 'simple-interest':
    case 'sip-calculator':
    case 'inflation-calculator':
    case 'savings-goal':
    case 'rule-of-72':
    case 'roi-calculator':
    case 'salary-calculator':
    case 'freelance-rate-calculator':
    case 'discount-calculator':
    case 'tip-calculator':
    case 'split-bill':
    case 'unit-price':
    case 'vat-calculator':
    case 'percentage-calculator':
    case 'percentage-change':
    case 'ratio-calculator':
    case 'proportion-calculator':
    case 'average-calculator':
    case 'weighted-average':
    case 'prime-checker':
    case 'gcd-lcm':
    case 'factorial-calculator':
    case 'exponent-calculator':
    case 'logarithm-calculator':
    case 'modulo-calculator':
    case 'quadratic-solver':
    case 'fraction-calculator':
    case 'bmi-calculator':
    case 'calorie-calculator':
    case 'fuel-cost-calculator':
    case 'electricity-cost-calculator':
    case 'pace-calculator':
    case 'resolution-calculator':
      return <Calculator className={className} />;
    case 'length-converter':
    case 'weight-converter':
    case 'temperature-converter':
    case 'speed-converter':
    case 'area-converter':
    case 'volume-converter':
    case 'bytes-converter':
    case 'roman-numerals':
    case 'number-to-words':
    case 'amount-in-words':
      return <ArrowLeftRight className={className} />;
    case 'time-calculator':
    case 'duration-calculator':
    case 'timezone-converter':
    case 'world-clock':
    case 'stopwatch':
    case 'timer':
    case 'pomodoro-timer':
    case 'countdown-timer':
    case 'relative-time':
      return <Clock className={className} />;
    case 'date-difference':
    case 'working-days':
    case 'add-days':
    case 'age-calculator':
    case 'week-number':
    case 'iso-8601-formatter':
      return <Calendar className={className} />;
    case 'wifi-qr':
    case 'vcard-qr':
    case 'qr-scanner':
    case 'barcode-generator':
    case 'ean-barcode':
    case 'upc-barcode':
      return <QrCode className={className} />;
    case 'random-number':
    case 'random-color':
    case 'random-name':
    case 'random-picker':
    case 'dice-roller':
      return <Dices className={className} />;
    case 'tone-generator':
    case 'noise-generator':
    case 'metronome':
    case 'frequency-sweep':
    case 'binaural-beats':
    case 'dtmf-generator':
    case 'audio-volume':
    case 'audio-fade':
    case 'audio-speed':
    case 'audio-tempo':
    case 'audio-pitch':
    case 'normalize-audio':
    case 'remove-silence':
      return <SlidersHorizontal className={className} />;
    case 'audio-inspector':
    case 'audio-waveform':
    case 'audio-spectrogram':
    case 'reverse-audio':
    case 'stereo-to-mono':
    case 'audio-joiner':
      return <AudioLines className={className} />;
    case 'audio-trimmer':
    case 'video-trim':
      return <Scissors className={className} />;
    case 'audio-converter':
    case 'video-converter':
      return <ArrowLeftRight className={className} />;
    case 'extract-audio':
      return <Volume2 className={className} />;
    case 'mute-video':
      return <VolumeX className={className} />;
    case 'voice-recorder':
      return <Mic className={className} />;
    case 'screen-recorder':
      return <Monitor className={className} />;
    case 'webcam-recorder':
      return <Video className={className} />;
    case 'video-inspector':
    case 'video-frame-extractor':
    case 'video-thumbnails':
    case 'video-to-gif':
    case 'gif-maker-media':
      return <Film className={className} />;
    case 'video-crop':
      return <Crop className={className} />;
    case 'video-compress':
      return <Minimize2 className={className} />;
    case 'video-resize':
      return <Scaling className={className} />;
    case 'video-rotate':
      return <RotateCw className={className} />;
    case 'batch-images':
    case 'image-transform':
      return <Files className={className} />;
    default:
      return <CategoryIcon categoryId={category} className={className} />;
  }
};
