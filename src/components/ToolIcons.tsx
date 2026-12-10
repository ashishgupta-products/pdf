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
      return <Terminal className={className} />;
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
      return <KeyRound className={className} />;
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
      return <FolderArchive className={className} />;
    case 'timestamp-converter':
      return <Clock className={className} />;
    case 'invoice-generator':
      return <Receipt className={className} />;
    case 'scientific-calculator':
    case 'compound-interest':
      return <Calculator className={className} />;
    case 'batch-images':
    case 'image-transform':
      return <Files className={className} />;
    default:
      return <CategoryIcon categoryId={category} className={className} />;
  }
};
