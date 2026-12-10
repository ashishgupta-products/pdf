import React, { useState } from 'react';
import { ArrowLeft, Star, ArrowRight, Link2, Check } from 'lucide-react';
import { TOOLS, getCategoryMeta, getToolById } from '../data/catalog';
import { ToolIcon } from './ToolIcons';
import { getCanonicalToolSlug } from '../utils/router';
import { PhotoEditorTool } from '../tools/PhotoEditorTool';
import { ImageProcessorTool } from '../tools/ImageTools';
import {
  ImageEffectsTool,
  ImageRegionRedactTool,
  ImageColorPaletteTool,
  ColorBlindnessImageTool,
  BackgroundRemoverTool,
  ImageToAsciiTool,
} from '../tools/ImageEffectsSuite';
import {
  ImageTransformTool,
  BatchImageProcessorTool,
  ImageToBase64Tool,
  ImageMetadataTool,
  ImageGridSplitterTool,
  ImageStitchContactTool,
  ImageCompareTool,
  ImageViewerTool,
} from '../tools/ImageCoreSuite';
import {
  ScreenshotMockupTool,
  ImageTextOverlayTool,
  FaviconAppIconTool,
  GifTools,
  SpriteSheetTool,
  ImageGeneratorSuiteTool,
  WebcamPhotoTool,
} from '../tools/ImageStudioGenSuite';
import { PdfTools } from '../tools/PdfTools';
import {
  PdfViewerTool,
  PdfOrganizerSuite,
  PdfMetadataTool,
  PdfSizeAnalyzerTool,
  PdfPresentationTool,
} from '../tools/PdfOrganizerSuite';
import {
  PdfToImagesTool,
  ImagesToPdfTool,
  PdfToTextTool,
  HtmlToPdfTool,
} from '../tools/PdfConvertSuite';
import {
  PdfInteractiveEditorTool,
  PdfStampTool,
  PdfCropResizeTool,
  PdfFlattenGrayscaleTool,
  PdfScreenshotTool,
} from '../tools/PdfSecurityEditorSuite';
import {
  PdfResizeTool,
  PdfImpositionTool,
  PdfSplitHalfTool,
  PdfBlankPagesTool,
  PdfAlternateMixTool,
  PdfBatesStampTool,
  PdfMarginsOrientationTool,
} from '../tools/PdfPageLayoutSuite';
import {
  PdfCompareTool,
  PdfDarkInvertTool,
  PdfRepairTool,
  PdfFormTool,
  PdfSearchStatsTool,
  TextCsvToPdfTool,
  PdfQrStampTool,
} from '../tools/PdfInspectConvertSuite';
import { PdfPasswordSecurityTool } from '../tools/PdfSecurityPasswordSuite';
import { PdfDeepInspectorTool } from '../tools/PdfDeepInspectorSuite';
import { OfficeToPdfTool, PdfToHtmlTool, LatexEditorTool } from '../tools/PdfOfficeDocSuite';
import { ZipCreatorTool, ZipExtractorTool } from '../tools/ZipTools';
import {
  JsonFormatterTool,
  RegexTesterTool,
  TimestampConverterTool,
  Base64HashTool,
} from '../tools/DataDevTools';
import { CsvWorkbenchTool, CsvChartTool, StatsCalculatorTool } from '../tools/DataCsvSuite';
import { JsonWorkbenchTool, JsonDiffTool, MockDataGeneratorTool } from '../tools/DataJsonSuite';
import {
  PasswordGeneratorTool,
  UnitConverterTool,
  WordCounterTool,
  QrCodeTool,
  ColorPickerTool,
  InvoiceGeneratorTool,
  UpsideDownTextTool,
} from '../tools/UtilityTools';
import type { DroppedPayload } from '../types/jellykit';

interface ToolRunnerProps {
  toolId: string;
  payload?: DroppedPayload;
  isFavorite: boolean;
  onToggleFavorite: (toolId: string) => void;
  onRecordFile: (file: File, toolId: string, toolName: string) => void;
  onOpenTool: (toolId: string) => void;
  onBack: () => void;
}

export const ToolRunner: React.FC<ToolRunnerProps> = ({
  toolId,
  payload,
  isFavorite,
  onToggleFavorite,
  onRecordFile,
  onOpenTool,
  onBack,
}) => {
  const [linkCopied, setLinkCopied] = useState(false);
  const tool = getToolById(toolId);
  if (!tool) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center">
        <p className="text-sm text-[var(--text-muted)]">Tool not found.</p>
      </div>
    );
  }

  const cat = getCategoryMeta(tool.category);
  const record = (file: File) => onRecordFile(file, tool.id, tool.name);

  const renderToolBody = () => {
    switch (tool.id) {
      case 'photo-editor':
        return <PhotoEditorTool initialPayload={payload} onRecordFile={record} />;
      case 'image-compressor':
        return (
          <ImageProcessorTool
            mode="compress"
            initialPayload={payload}
            onRecordFile={record}
          />
        );
      case 'image-converter':
        return (
          <ImageProcessorTool
            mode="convert"
            initialPayload={payload}
            onRecordFile={record}
          />
        );
      case 'screenshot-studio':
        return <ScreenshotMockupTool defaultFrame="macos" initialPayload={payload} onRecordFile={record} />;
      case 'browser-mockup':
        return <ScreenshotMockupTool defaultFrame="browser" initialPayload={payload} onRecordFile={record} />;
      case 'macos-window-frame':
        return <ScreenshotMockupTool defaultFrame="macos" initialPayload={payload} onRecordFile={record} />;
      case 'windows-window-frame':
        return <ScreenshotMockupTool defaultFrame="windows" initialPayload={payload} onRecordFile={record} />;
      case 'phone-mockup':
        return <ScreenshotMockupTool defaultFrame="phone" initialPayload={payload} onRecordFile={record} />;
      case 'laptop-mockup':
        return <ScreenshotMockupTool defaultFrame="laptop" initialPayload={payload} onRecordFile={record} />;
      case 'image-border':
        return <ScreenshotMockupTool defaultFrame="none" initialPayload={payload} onRecordFile={record} />;
      case 'image-resize':
        return <ImageTransformTool mode="resize" initialPayload={payload} onRecordFile={record} />;
      case 'image-crop':
        return <ImageTransformTool mode="crop" initialPayload={payload} onRecordFile={record} />;
      case 'image-rotate':
        return <ImageTransformTool mode="rotate" initialPayload={payload} onRecordFile={record} />;
      case 'image-flip':
        return <ImageTransformTool mode="flip" initialPayload={payload} onRecordFile={record} />;
      case 'rounded-corners':
        return <ImageTransformTool mode="rounded" initialPayload={payload} onRecordFile={record} />;
      case 'circle-crop':
        return <ImageTransformTool mode="circle" initialPayload={payload} onRecordFile={record} />;
      case 'image-dimensions':
        return <ImageTransformTool mode="dimensions" initialPayload={payload} onRecordFile={record} />;
      case 'image-metadata':
        return <ImageMetadataTool initialPayload={payload} onRecordFile={record} />;
      case 'remove-metadata':
        return <ImageMetadataTool stripDefault initialPayload={payload} onRecordFile={record} />;
      case 'image-optimizer':
        return <BatchImageProcessorTool defaultFormat="image/webp" defaultQuality={78} initialPayload={payload} onRecordFile={record} />;
      case 'batch-resize':
      case 'batch-convert':
      case 'batch-compress':
      case 'image-transform':
      case 'batch-rotate':
      case 'batch-crop':
      case 'batch-images':
        return <BatchImageProcessorTool initialPayload={payload} onRecordFile={record} />;
      case 'jpg-to-png':
      case 'webp-to-png':
      case 'avif-to-png':
      case 'bmp-to-png':
      case 'gif-to-png':
      case 'svg-to-png':
        return <BatchImageProcessorTool defaultFormat="image/png" initialPayload={payload} onRecordFile={record} />;
      case 'png-to-jpg':
      case 'webp-to-jpg':
      case 'avif-to-jpg':
        return <BatchImageProcessorTool defaultFormat="image/jpeg" initialPayload={payload} onRecordFile={record} />;
      case 'jpg-to-webp':
      case 'png-to-webp':
        return <BatchImageProcessorTool defaultFormat="image/webp" initialPayload={payload} onRecordFile={record} />;
      case 'image-redact':
        return <ImageRegionRedactTool defaultStyle="blur" initialPayload={payload} onRecordFile={record} />;
      case 'image-pixelate':
        return <ImageRegionRedactTool defaultStyle="pixelate" initialPayload={payload} onRecordFile={record} />;
      case 'image-split':
        return <ImageGridSplitterTool initialPayload={payload} onRecordFile={record} />;
      case 'image-combine':
      case 'screenshot-stitch-vertical':
        return <ImageStitchContactTool layout="vertical" initialPayload={payload} onRecordFile={record} />;
      case 'screenshot-stitch-horizontal':
        return <ImageStitchContactTool layout="horizontal" initialPayload={payload} onRecordFile={record} />;
      case 'contact-sheet':
        return <ImageStitchContactTool layout="contact" initialPayload={payload} onRecordFile={record} />;
      case 'color-extractor':
      case 'image-palette':
        return <ImageColorPaletteTool initialPayload={payload} onRecordFile={record} />;
      case 'image-compare':
        return <ImageCompareTool onRecordFile={record} />;
      case 'image-viewer':
        return <ImageViewerTool initialPayload={payload} onRecordFile={record} />;
      case 'image-to-base64':
        return <ImageToBase64Tool initialPayload={payload} onRecordFile={record} />;
      case 'image-watermark':
        return <ImageTextOverlayTool mode="watermark" initialPayload={payload} onRecordFile={record} />;
      case 'meme-generator':
        return <ImageTextOverlayTool mode="meme" initialPayload={payload} onRecordFile={record} />;
      case 'add-caption':
        return <ImageTextOverlayTool mode="caption" initialPayload={payload} onRecordFile={record} />;
      case 'add-text-to-image':
        return <ImageTextOverlayTool mode="text" initialPayload={payload} onRecordFile={record} />;
      case 'image-filters':
        return <ImageEffectsTool defaultEffect="sepia" initialPayload={payload} onRecordFile={record} />;
      case 'image-effects':
        return <ImageEffectsTool defaultEffect="duotone" initialPayload={payload} onRecordFile={record} />;
      case 'grayscale-image':
        return <ImageEffectsTool defaultEffect="grayscale" initialPayload={payload} onRecordFile={record} />;
      case 'sepia-filter':
        return <ImageEffectsTool defaultEffect="sepia" initialPayload={payload} onRecordFile={record} />;
      case 'invert-image':
        return <ImageEffectsTool defaultEffect="invert" initialPayload={payload} onRecordFile={record} />;
      case 'duotone-generator':
        return <ImageEffectsTool defaultEffect="duotone" initialPayload={payload} onRecordFile={record} />;
      case 'posterize-image':
        return <ImageEffectsTool defaultEffect="posterize" initialPayload={payload} onRecordFile={record} />;
      case 'threshold-image':
        return <ImageEffectsTool defaultEffect="threshold" initialPayload={payload} onRecordFile={record} />;
      case 'emboss-image':
        return <ImageEffectsTool defaultEffect="emboss" initialPayload={payload} onRecordFile={record} />;
      case 'edge-detection':
        return <ImageEffectsTool defaultEffect="edge" initialPayload={payload} onRecordFile={record} />;
      case 'photo-to-sketch':
        return <ImageEffectsTool defaultEffect="sketch" initialPayload={payload} onRecordFile={record} />;
      case 'halftone-generator':
        return <ImageEffectsTool defaultEffect="halftone" initialPayload={payload} onRecordFile={record} />;
      case 'pixel-art-maker':
        return <ImageEffectsTool defaultEffect="pixelate" initialPayload={payload} onRecordFile={record} />;
      case 'colorize-image':
        return <ImageEffectsTool defaultEffect="colorize" initialPayload={payload} onRecordFile={record} />;
      case 'vignette-effect':
        return <ImageEffectsTool defaultEffect="vignette" initialPayload={payload} onRecordFile={record} />;
      case 'film-grain':
        return <ImageEffectsTool defaultEffect="grain" initialPayload={payload} onRecordFile={record} />;
      case 'blur-image':
        return <ImageEffectsTool defaultEffect="blur" initialPayload={payload} onRecordFile={record} />;
      case 'sharpen-image':
        return <ImageEffectsTool defaultEffect="sharpen" initialPayload={payload} onRecordFile={record} />;
      case 'gamma-correction':
        return <ImageEffectsTool defaultEffect="gamma" initialPayload={payload} onRecordFile={record} />;
      case 'hue-shift':
        return <ImageEffectsTool defaultEffect="hue" initialPayload={payload} onRecordFile={record} />;
      case 'solarize-image':
        return <ImageEffectsTool defaultEffect="solarize" initialPayload={payload} onRecordFile={record} />;
      case 'image-color-blindness':
      case 'color-blindness-simulator':
        return <ColorBlindnessImageTool initialPayload={payload} onRecordFile={record} />;
      case 'remove-background':
        return <BackgroundRemoverTool preset="solid" initialPayload={payload} onRecordFile={record} />;
      case 'remove-white-background':
        return <BackgroundRemoverTool preset="white" initialPayload={payload} onRecordFile={record} />;
      case 'signature-extractor':
        return <BackgroundRemoverTool preset="signature" initialPayload={payload} onRecordFile={record} />;
      case 'green-screen-remover':
        return <BackgroundRemoverTool preset="greenscreen" initialPayload={payload} onRecordFile={record} />;
      case 'image-to-ascii':
        return <ImageToAsciiTool initialPayload={payload} onRecordFile={record} />;
      case 'favicon-generator':
        return <FaviconAppIconTool mode="favicon" initialPayload={payload} onRecordFile={record} />;
      case 'text-favicon':
        return <FaviconAppIconTool mode="text-favicon" initialPayload={payload} onRecordFile={record} />;
      case 'image-to-ico':
        return <FaviconAppIconTool mode="ico" initialPayload={payload} onRecordFile={record} />;
      case 'app-icon-generator':
        return <FaviconAppIconTool mode="app-icons" initialPayload={payload} onRecordFile={record} />;
      case 'gif-maker':
        return <GifTools mode="maker" initialPayload={payload} onRecordFile={record} />;
      case 'gif-frames':
        return <GifTools mode="frames" initialPayload={payload} onRecordFile={record} />;
      case 'sprite-sheet-generator':
        return <SpriteSheetTool onRecordFile={record} />;
      case 'placeholder-image':
        return <ImageGeneratorSuiteTool kind="placeholder" />;
      case 'background-generator':
        return <ImageGeneratorSuiteTool kind="background" />;
      case 'mesh-gradient-generator':
        return <ImageGeneratorSuiteTool kind="mesh" />;
      case 'pattern-generator':
        return <ImageGeneratorSuiteTool kind="pattern" />;
      case 'noise-texture-generator':
        return <ImageGeneratorSuiteTool kind="noise" />;
      case 'css-pattern-generator':
        return <ImageGeneratorSuiteTool kind="css-pattern" />;
      case 'webcam-photo':
        return <WebcamPhotoTool />;
      case 'merge-pdf':
        return <PdfTools mode="merge" initialPayload={payload} onRecordFile={record} />;
      case 'split-pdf':
        return <PdfTools mode="split" initialPayload={payload} onRecordFile={record} />;
      case 'compress-pdf':
        return <PdfTools mode="compress" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-viewer':
        return <PdfViewerTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-studio':
        return <PdfOrganizerSuite preset="studio" initialPayload={payload} onRecordFile={record} />;
      case 'page-organizer':
        return <PdfOrganizerSuite preset="organizer" initialPayload={payload} onRecordFile={record} />;
      case 'extract-pages':
        return <PdfOrganizerSuite preset="extract" initialPayload={payload} onRecordFile={record} />;
      case 'delete-pages':
        return <PdfOrganizerSuite preset="delete" initialPayload={payload} onRecordFile={record} />;
      case 'reorder-pages':
        return <PdfOrganizerSuite preset="reorder" initialPayload={payload} onRecordFile={record} />;
      case 'rotate-pages':
        return <PdfOrganizerSuite preset="rotate" initialPayload={payload} onRecordFile={record} />;
      case 'duplicate-pages':
        return <PdfOrganizerSuite preset="duplicate" initialPayload={payload} onRecordFile={record} />;
      case 'reverse-pages':
        return <PdfOrganizerSuite preset="reverse" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-metadata':
        return <PdfMetadataTool initialPayload={payload} onRecordFile={record} />;
      case 'remove-pdf-metadata':
        return <PdfMetadataTool stripDefault initialPayload={payload} onRecordFile={record} />;
      case 'pdf-size-analyzer':
        return <PdfSizeAnalyzerTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-images':
        return <PdfToImagesTool initialPayload={payload} onRecordFile={record} />;
      case 'images-to-pdf':
        return <ImagesToPdfTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-text':
        return <PdfToTextTool initialPayload={payload} onRecordFile={record} />;
      case 'html-to-pdf':
        return <HtmlToPdfTool defaultMode="html" />;
      case 'markdown-to-pdf':
        return <HtmlToPdfTool defaultMode="markdown" />;
      case 'pdf-editor':
        return <PdfInteractiveEditorTool initialMode="text" initialPayload={payload} onRecordFile={record} />;
      case 'sign-pdf':
        return <PdfInteractiveEditorTool initialMode="sign" initialPayload={payload} onRecordFile={record} />;
      case 'redact-pdf':
        return <PdfInteractiveEditorTool initialMode="redact" initialPayload={payload} onRecordFile={record} />;
      case 'watermark-pdf':
        return <PdfStampTool mode="watermark" initialPayload={payload} onRecordFile={record} />;
      case 'page-numbers-pdf':
        return <PdfStampTool mode="numbers" initialPayload={payload} onRecordFile={record} />;
      case 'header-footer-pdf':
        return <PdfStampTool mode="header-footer" initialPayload={payload} onRecordFile={record} />;
      case 'crop-pdf':
        return <PdfCropResizeTool initialPayload={payload} onRecordFile={record} />;
      case 'flatten-pdf':
        return <PdfFlattenGrayscaleTool initialPayload={payload} onRecordFile={record} />;
      case 'grayscale-pdf':
        return <PdfFlattenGrayscaleTool grayscaleDefault initialPayload={payload} onRecordFile={record} />;
      case 'resize-pdf':
        return <PdfResizeTool initialPayload={payload} onRecordFile={record} />;
      case 'nup-pdf':
        return <PdfImpositionTool mode="nup" initialPayload={payload} onRecordFile={record} />;
      case 'booklet-pdf':
        return <PdfImpositionTool mode="booklet" initialPayload={payload} onRecordFile={record} />;
      case 'split-half-pdf':
        return <PdfSplitHalfTool initialPayload={payload} onRecordFile={record} />;
      case 'insert-blank-pages':
        return <PdfBlankPagesTool initialPayload={payload} onRecordFile={record} />;
      case 'alternate-mix-pdf':
        return <PdfAlternateMixTool onRecordFile={record} />;
      case 'bates-numbering-pdf':
        return <PdfBatesStampTool mode="bates" initialPayload={payload} onRecordFile={record} />;
      case 'stamp-date-pdf':
        return <PdfBatesStampTool mode="badge" initialPayload={payload} onRecordFile={record} />;
      case 'margin-pad-pdf':
        return <PdfMarginsOrientationTool mode="margins" initialPayload={payload} onRecordFile={record} />;
      case 'fix-orientation-pdf':
        return <PdfMarginsOrientationTool mode="orientation" initialPayload={payload} onRecordFile={record} />;
      case 'compare-pdf':
        return <PdfCompareTool onRecordFile={record} />;
      case 'invert-dark-pdf':
        return <PdfDarkInvertTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-extract-images':
        return <PdfToImagesTool initialPayload={payload} onRecordFile={record} />;
      case 'repair-pdf':
        return <PdfRepairTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-form-inspector':
        return <PdfFormTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-search':
        return <PdfSearchStatsTool mode="search" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-word-counter':
        return <PdfSearchStatsTool mode="word-counter" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-json':
        return <PdfSearchStatsTool mode="to-json" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-markdown':
        return <PdfSearchStatsTool mode="to-markdown" initialPayload={payload} onRecordFile={record} />;
      case 'txt-to-pdf':
        return <TextCsvToPdfTool mode="text" />;
      case 'csv-to-pdf':
        return <TextCsvToPdfTool mode="csv" />;
      case 'pdf-qr-stamp':
        return <PdfQrStampTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-annotate':
        return <PdfInteractiveEditorTool initialMode="highlight" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-screenshot':
        return <PdfScreenshotTool initialPayload={payload} onRecordFile={record} />;
      case 'remove-pages-range':
        return <PdfTools mode="remove-range" initialPayload={payload} onRecordFile={record} />;
      case 'extract-odd-even':
        return <PdfTools mode="odd-even" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-presentation':
        return <PdfPresentationTool initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-png':
        return <PdfToImagesTool defaultFormat="image/png" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-jpg':
        return <PdfToImagesTool defaultFormat="image/jpeg" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-to-webp':
        return <PdfToImagesTool defaultFormat="image/webp" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-structure':
        return <PdfDeepInspectorTool mode="structure" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-page-counter':
        return <PdfDeepInspectorTool mode="page-counter" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-page-dimensions':
        return <PdfDeepInspectorTool mode="dimensions" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-version':
        return <PdfDeepInspectorTool mode="version" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-fonts':
        return <PdfDeepInspectorTool mode="fonts" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-attachments':
        return <PdfDeepInspectorTool mode="attachments" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-color-space':
        return <PdfDeepInspectorTool mode="color-space" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-unlock':
        return <PdfPasswordSecurityTool mode="unlock" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-protect':
        return <PdfPasswordSecurityTool mode="protect" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-change-password':
        return <PdfPasswordSecurityTool mode="change" initialPayload={payload} onRecordFile={record} />;
      case 'pdf-restrict':
        return <PdfPasswordSecurityTool mode="restrict" initialPayload={payload} onRecordFile={record} />;
      case 'docx-to-pdf':
        return <OfficeToPdfTool kind="docx" onRecordFile={record} />;
      case 'pptx-to-pdf':
        return <OfficeToPdfTool kind="pptx" onRecordFile={record} />;
      case 'xlsx-to-pdf':
        return <OfficeToPdfTool kind="xlsx" onRecordFile={record} />;
      case 'pdf-to-html':
        return <PdfToHtmlTool initialPayload={payload} onRecordFile={record} />;
      case 'latex-editor':
        return <LatexEditorTool />;
      case 'zip-creator':
        return <ZipCreatorTool initialPayload={payload} onRecordFile={record} />;
      case 'zip-extractor':
        return <ZipExtractorTool initialPayload={payload} onRecordFile={record} />;
      case 'json-formatter':
        return <JsonFormatterTool initialPayload={payload} onRecordFile={record} />;
      case 'csv-studio':
        return <CsvWorkbenchTool defaultTab="explore" initialPayload={payload} onRecordFile={record} />;
      case 'csv-analyzer':
      case 'csv-missing':
        return <CsvWorkbenchTool defaultTab="analyze" initialPayload={payload} onRecordFile={record} />;
      case 'csv-cleaner':
      case 'csv-duplicates':
      case 'csv-formatter':
        return <CsvWorkbenchTool defaultTab="clean" initialPayload={payload} onRecordFile={record} />;
      case 'csv-split-column':
      case 'csv-merge-columns':
        return <CsvWorkbenchTool defaultTab="columns" initialPayload={payload} onRecordFile={record} />;
      case 'csv-sort-filter':
        return <CsvWorkbenchTool defaultTab="explore" initialPayload={payload} onRecordFile={record} />;
      case 'csv-validator':
        return <CsvWorkbenchTool defaultTab="validate" initialPayload={payload} onRecordFile={record} />;
      case 'csv-to-json':
        return <CsvWorkbenchTool defaultTab="convert" defaultConvertFormat="json" initialPayload={payload} onRecordFile={record} />;
      case 'tsv-to-csv':
        return <CsvWorkbenchTool defaultTab="convert" defaultInputDelimiter={'\t'} defaultOutputDelimiter="," defaultConvertFormat="csv" initialPayload={payload} onRecordFile={record} />;
      case 'csv-to-tsv':
        return <CsvWorkbenchTool defaultTab="convert" defaultInputDelimiter="," defaultConvertFormat="tsv" initialPayload={payload} onRecordFile={record} />;
      case 'csv-delimiter-converter':
        return <CsvWorkbenchTool defaultTab="convert" defaultConvertFormat="csv" initialPayload={payload} onRecordFile={record} />;
      case 'csv-to-sql':
        return <CsvWorkbenchTool defaultTab="convert" defaultConvertFormat="sql" initialPayload={payload} onRecordFile={record} />;
      case 'csv-chart':
        return <CsvChartTool initialPayload={payload} onRecordFile={record} />;
      case 'statistics-calculator':
      case 'standard-deviation':
      case 'percentile-calculator':
        return <StatsCalculatorTool />;
      case 'json-studio':
        return <JsonWorkbenchTool defaultMode="studio" initialPayload={payload} onRecordFile={record} />;
      case 'json-validator':
        return <JsonWorkbenchTool defaultMode="validator" initialPayload={payload} onRecordFile={record} />;
      case 'json-minifier':
        return <JsonWorkbenchTool defaultMode="minifier" initialPayload={payload} onRecordFile={record} />;
      case 'json-viewer':
        return <JsonWorkbenchTool defaultMode="viewer" initialPayload={payload} onRecordFile={record} />;
      case 'json-sort-keys':
        return <JsonWorkbenchTool defaultMode="sort-keys" initialPayload={payload} onRecordFile={record} />;
      case 'json-flatten':
        return <JsonWorkbenchTool defaultMode="flatten" initialPayload={payload} onRecordFile={record} />;
      case 'json-unflatten':
        return <JsonWorkbenchTool defaultMode="unflatten" initialPayload={payload} onRecordFile={record} />;
      case 'json-escape':
        return <JsonWorkbenchTool defaultMode="escape" initialPayload={payload} onRecordFile={record} />;
      case 'json-unescape':
        return <JsonWorkbenchTool defaultMode="unescape" initialPayload={payload} onRecordFile={record} />;
      case 'json-to-csv':
        return <JsonWorkbenchTool defaultMode="to-csv" initialPayload={payload} onRecordFile={record} />;
      case 'json-to-typescript':
        return <JsonWorkbenchTool defaultMode="to-ts" initialPayload={payload} onRecordFile={record} />;
      case 'json-schema':
        return <JsonWorkbenchTool defaultMode="schema" initialPayload={payload} onRecordFile={record} />;
      case 'json-to-sql':
        return <JsonWorkbenchTool defaultMode="to-sql" initialPayload={payload} onRecordFile={record} />;
      case 'yaml-json':
        return <JsonWorkbenchTool defaultMode="yaml-json" initialPayload={payload} onRecordFile={record} />;
      case 'json-path':
        return <JsonWorkbenchTool defaultMode="jsonpath" initialPayload={payload} onRecordFile={record} />;
      case 'json-diff':
        return <JsonDiffTool />;
      case 'mock-data-generator':
        return <MockDataGeneratorTool defaultFormat="json" />;
      case 'mock-csv':
        return <MockDataGeneratorTool defaultFormat="csv" />;
      case 'regex-tester':
        return <RegexTesterTool />;
      case 'timestamp-converter':
        return <TimestampConverterTool initialPayload={payload} />;
      case 'base64-hash':
        return <Base64HashTool />;
      case 'password-generator':
        return <PasswordGeneratorTool />;
      case 'unit-converter':
        return <UnitConverterTool />;
      case 'word-counter':
        return <WordCounterTool initialPayload={payload} />;
      case 'upside-down-text':
        return <UpsideDownTextTool initialPayload={payload} />;
      case 'qr-generator':
        return <QrCodeTool initialPayload={payload} />;
      case 'color-picker':
        return <ColorPickerTool initialPayload={payload} />;
      case 'invoice-generator':
        return <InvoiceGeneratorTool />;
      default: {
        const alternatives = TOOLS.filter((t) => t.implemented).slice(0, 6);
        return (
          <div className="glass-recessed rounded-md p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                {tool.name} — {cat.name}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                This entry is indexed in the full Jellykit catalog. Launch any of these working
                local modules directly in your browser:
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {alternatives.map((alt) => (
                <button
                  key={alt.id}
                  type="button"
                  onClick={() => onOpenTool(alt.id)}
                  className="glass-pill flex items-center justify-between rounded-md px-3.5 py-2.5 text-left"
                >
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    {alt.name}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                </button>
              ))}
            </div>
          </div>
        );
      }
    }
  };

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 lg:px-8 py-8 space-y-5">
      <div className="flex items-center justify-between gap-3 no-print">
        <button
          type="button"
          onClick={onBack}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--text-muted)] hidden md:inline">
            /tools/{getCanonicalToolSlug(tool.id)}/
          </span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.href);
              setLinkCopied(true);
              setTimeout(() => setLinkCopied(false), 1200);
            }}
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium"
            title="Copy tool URL"
          >
            {linkCopied ? (
              <Check className="h-3.5 w-3.5 text-[var(--led-green)]" />
            ) : (
              <Link2 className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            )}
            <span className="hidden sm:inline">{linkCopied ? 'Copied' : 'Copy link'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            aria-label={isFavorite ? 'Remove favorite' : 'Add to favorites'}
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                isFavorite
                  ? 'fill-[var(--accent)] text-[var(--accent)]'
                  : 'text-[var(--text-muted)]'
              }`}
            />
            <span>{isFavorite ? 'Starred' : 'Star'}</span>
          </button>
        </div>
      </div>

      <div className="glass-panel rounded-lg p-5 sm:p-7 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-plate)] pb-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)]">
              <ToolIcon toolId={tool.id} category={tool.category} className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
                {tool.name}
              </h1>
              <p className="text-xs text-[var(--text-secondary)]">{tool.description}</p>
            </div>
          </div>

          {payload?.detectedNote && (
            <span className="rounded bg-[var(--surface-well)] border border-[var(--border-plate)] px-3 py-1 font-mono text-[11px] font-medium text-[var(--text-secondary)] shrink-0">
              {payload.detectedNote}
            </span>
          )}
        </div>

        {renderToolBody()}
      </div>

      {/* Related Tools in Category */}
      {(() => {
        const related = TOOLS.filter(
          (t) => t.category === tool.category && t.id !== tool.id && t.implemented
        ).slice(0, 4);
        if (related.length === 0) return null;
        return (
          <section className="space-y-2.5 no-print">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              More in {cat.name}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {related.map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onOpenTool(rel.id)}
                  className="glass-pill rounded-md p-3 text-left flex items-center gap-2.5 group"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)] group-hover:text-[var(--accent)]">
                    <ToolIcon toolId={rel.id} category={rel.category} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                      {rel.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                      /tools/{getCanonicalToolSlug(rel.id)}/
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        );
      })()}
    </div>
  );
};
