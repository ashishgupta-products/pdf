import React, { Suspense, useState } from 'react';
import { ArrowLeft, Star, ArrowRight, Link2, Check } from 'lucide-react';
import { TOOLS, getCategoryMeta, getToolById } from '../data/catalog';
import { ToolIcon } from './ToolIcons';
import { RouteLink } from './RouteLink';
import { getCanonicalToolSlug } from '../utils/router';
import { buildToolSeoContent } from '../utils/seo';
import { useI18n } from '../i18n/I18nContext';
import type { DroppedPayload } from '../types/jellykit';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function lazyTool<M extends Record<string, any>, K extends keyof M>(
  loader: () => Promise<M>,
  exportName: K
): React.LazyExoticComponent<M[K]> {
  return React.lazy(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });
}

const loadResumeBuilder = () => import('../tools/ResumeBuilderTool');
const loadPhotoEditor = () => import('../tools/PhotoEditorTool');
const loadImageTools = () => import('../tools/ImageTools');
const loadImageEffects = () => import('../tools/ImageEffectsSuite');
const loadImageCore = () => import('../tools/ImageCoreSuite');
const loadImageStudioGen = () => import('../tools/ImageStudioGenSuite');
const loadPdfTools = () => import('../tools/PdfTools');
const loadPdfOrganizer = () => import('../tools/PdfOrganizerSuite');
const loadPdfConvert = () => import('../tools/PdfConvertSuite');
const loadPdfSecurityEditor = () => import('../tools/PdfSecurityEditorSuite');
const loadPdfPageLayout = () => import('../tools/PdfPageLayoutSuite');
const loadPdfInspectConvert = () => import('../tools/PdfInspectConvertSuite');
const loadPdfSecurityPassword = () => import('../tools/PdfSecurityPasswordSuite');
const loadPdfDeepInspector = () => import('../tools/PdfDeepInspectorSuite');
const loadPdfOfficeDoc = () => import('../tools/PdfOfficeDocSuite');
const loadZipTools = () => import('../tools/ZipTools');
const loadDataDev = () => import('../tools/DataDevTools');
const loadDataCsv = () => import('../tools/DataCsvSuite');
const loadDataJson = () => import('../tools/DataJsonSuite');
const loadUtilityTools = () => import('../tools/UtilityTools');
const loadDevDiffRegexJwt = () => import('../tools/DevDiffRegexJwtSuite');
const loadDevEncoding = () => import('../tools/DevEncodingSuite');
const loadDevCodeFormat = () => import('../tools/DevCodeFormatSuite');
const loadDevWebNetGit = () => import('../tools/DevWebNetGitSuite');
const loadTextMarkdown = () => import('../tools/TextMarkdownSuite');
const loadTextAnalysis = () => import('../tools/TextAnalysisSuite');
const loadTextTransform = () => import('../tools/TextTransformSuite');
const loadTextFancyCrypto = () => import('../tools/TextFancyCryptoSuite');
const loadDesignColorGradient = () => import('../tools/DesignColorGradientSuite');
const loadDesignSvgTypeLayout = () => import('../tools/DesignSvgTypeLayoutSuite');
const loadFilesSuite = () => import('../tools/FilesSuite');
const loadUtilCalcMath = () => import('../tools/UtilCalcMathSuite');
const loadUtilFinanceLifestyle = () => import('../tools/UtilFinanceLifestyleSuite');
const loadUtilDateTimeAudio = () => import('../tools/UtilDateTimeAudioSuite');
const loadUtilQrBarcodeRandom = () => import('../tools/UtilQrBarcodeRandomSuite');
const loadBusinessSuite = () => import('../tools/BusinessSuite');
const loadSocialSuite = () => import('../tools/SocialSuite');
const loadSecuritySuite = () => import('../tools/SecuritySuite');
const loadMediaAudio = () => import('../tools/MediaAudioSuite');
const loadMediaVideo = () => import('../tools/MediaVideoSuite');

const ResumeBuilderTool = lazyTool(loadResumeBuilder, 'ResumeBuilderTool');
const PhotoEditorTool = lazyTool(loadPhotoEditor, 'PhotoEditorTool');
const ImageProcessorTool = lazyTool(loadImageTools, 'ImageProcessorTool');
const ImageEffectsTool = lazyTool(loadImageEffects, 'ImageEffectsTool');
const ImageRegionRedactTool = lazyTool(loadImageEffects, 'ImageRegionRedactTool');
const ImageColorPaletteTool = lazyTool(loadImageEffects, 'ImageColorPaletteTool');
const ColorBlindnessImageTool = lazyTool(loadImageEffects, 'ColorBlindnessImageTool');
const BackgroundRemoverTool = lazyTool(loadImageEffects, 'BackgroundRemoverTool');
const ImageToAsciiTool = lazyTool(loadImageEffects, 'ImageToAsciiTool');
const ImageTransformTool = lazyTool(loadImageCore, 'ImageTransformTool');
const BatchImageProcessorTool = lazyTool(loadImageCore, 'BatchImageProcessorTool');
const ImageToBase64Tool = lazyTool(loadImageCore, 'ImageToBase64Tool');
const ImageMetadataTool = lazyTool(loadImageCore, 'ImageMetadataTool');
const ImageGridSplitterTool = lazyTool(loadImageCore, 'ImageGridSplitterTool');
const ImageStitchContactTool = lazyTool(loadImageCore, 'ImageStitchContactTool');
const ImageCompareTool = lazyTool(loadImageCore, 'ImageCompareTool');
const ImageViewerTool = lazyTool(loadImageCore, 'ImageViewerTool');
const ScreenshotMockupTool = lazyTool(loadImageStudioGen, 'ScreenshotMockupTool');
const ImageTextOverlayTool = lazyTool(loadImageStudioGen, 'ImageTextOverlayTool');
const FaviconAppIconTool = lazyTool(loadImageStudioGen, 'FaviconAppIconTool');
const GifTools = lazyTool(loadImageStudioGen, 'GifTools');
const SpriteSheetTool = lazyTool(loadImageStudioGen, 'SpriteSheetTool');
const ImageGeneratorSuiteTool = lazyTool(loadImageStudioGen, 'ImageGeneratorSuiteTool');
const WebcamPhotoTool = lazyTool(loadImageStudioGen, 'WebcamPhotoTool');
const PdfTools = lazyTool(loadPdfTools, 'PdfTools');
const PdfViewerTool = lazyTool(loadPdfOrganizer, 'PdfViewerTool');
const PdfOrganizerSuite = lazyTool(loadPdfOrganizer, 'PdfOrganizerSuite');
const PdfMetadataTool = lazyTool(loadPdfOrganizer, 'PdfMetadataTool');
const PdfSizeAnalyzerTool = lazyTool(loadPdfOrganizer, 'PdfSizeAnalyzerTool');
const PdfPresentationTool = lazyTool(loadPdfOrganizer, 'PdfPresentationTool');
const PdfToImagesTool = lazyTool(loadPdfConvert, 'PdfToImagesTool');
const ImagesToPdfTool = lazyTool(loadPdfConvert, 'ImagesToPdfTool');
const PdfToTextTool = lazyTool(loadPdfConvert, 'PdfToTextTool');
const HtmlToPdfTool = lazyTool(loadPdfConvert, 'HtmlToPdfTool');
const PdfInteractiveEditorTool = lazyTool(loadPdfSecurityEditor, 'PdfInteractiveEditorTool');
const PdfStampTool = lazyTool(loadPdfSecurityEditor, 'PdfStampTool');
const PdfCropResizeTool = lazyTool(loadPdfSecurityEditor, 'PdfCropResizeTool');
const PdfFlattenGrayscaleTool = lazyTool(loadPdfSecurityEditor, 'PdfFlattenGrayscaleTool');
const PdfScreenshotTool = lazyTool(loadPdfSecurityEditor, 'PdfScreenshotTool');
const PdfResizeTool = lazyTool(loadPdfPageLayout, 'PdfResizeTool');
const PdfImpositionTool = lazyTool(loadPdfPageLayout, 'PdfImpositionTool');
const PdfSplitHalfTool = lazyTool(loadPdfPageLayout, 'PdfSplitHalfTool');
const PdfBlankPagesTool = lazyTool(loadPdfPageLayout, 'PdfBlankPagesTool');
const PdfAlternateMixTool = lazyTool(loadPdfPageLayout, 'PdfAlternateMixTool');
const PdfBatesStampTool = lazyTool(loadPdfPageLayout, 'PdfBatesStampTool');
const PdfMarginsOrientationTool = lazyTool(loadPdfPageLayout, 'PdfMarginsOrientationTool');
const PdfCompareTool = lazyTool(loadPdfInspectConvert, 'PdfCompareTool');
const PdfDarkInvertTool = lazyTool(loadPdfInspectConvert, 'PdfDarkInvertTool');
const PdfRepairTool = lazyTool(loadPdfInspectConvert, 'PdfRepairTool');
const PdfFormTool = lazyTool(loadPdfInspectConvert, 'PdfFormTool');
const PdfSearchStatsTool = lazyTool(loadPdfInspectConvert, 'PdfSearchStatsTool');
const TextCsvToPdfTool = lazyTool(loadPdfInspectConvert, 'TextCsvToPdfTool');
const PdfQrStampTool = lazyTool(loadPdfInspectConvert, 'PdfQrStampTool');
const PdfPasswordSecurityTool = lazyTool(loadPdfSecurityPassword, 'PdfPasswordSecurityTool');
const PdfDeepInspectorTool = lazyTool(loadPdfDeepInspector, 'PdfDeepInspectorTool');
const OfficeToPdfTool = lazyTool(loadPdfOfficeDoc, 'OfficeToPdfTool');
const PdfToHtmlTool = lazyTool(loadPdfOfficeDoc, 'PdfToHtmlTool');
const LatexEditorTool = lazyTool(loadPdfOfficeDoc, 'LatexEditorTool');
const ZipCreatorTool = lazyTool(loadZipTools, 'ZipCreatorTool');
const ZipExtractorTool = lazyTool(loadZipTools, 'ZipExtractorTool');
const JsonFormatterTool = lazyTool(loadDataDev, 'JsonFormatterTool');
const RegexTesterTool = lazyTool(loadDataDev, 'RegexTesterTool');
const TimestampConverterTool = lazyTool(loadDataDev, 'TimestampConverterTool');
const Base64HashTool = lazyTool(loadDataDev, 'Base64HashTool');
const CsvWorkbenchTool = lazyTool(loadDataCsv, 'CsvWorkbenchTool');
const CsvChartTool = lazyTool(loadDataCsv, 'CsvChartTool');
const StatsCalculatorTool = lazyTool(loadDataCsv, 'StatsCalculatorTool');
const JsonWorkbenchTool = lazyTool(loadDataJson, 'JsonWorkbenchTool');
const JsonDiffTool = lazyTool(loadDataJson, 'JsonDiffTool');
const MockDataGeneratorTool = lazyTool(loadDataJson, 'MockDataGeneratorTool');
const PasswordGeneratorTool = lazyTool(loadUtilityTools, 'PasswordGeneratorTool');
const UnitConverterTool = lazyTool(loadUtilityTools, 'UnitConverterTool');
const WordCounterTool = lazyTool(loadUtilityTools, 'WordCounterTool');
const QrCodeTool = lazyTool(loadUtilityTools, 'QrCodeTool');
const ColorPickerTool = lazyTool(loadUtilityTools, 'ColorPickerTool');
const InvoiceGeneratorTool = lazyTool(loadUtilityTools, 'InvoiceGeneratorTool');
const UpsideDownTextTool = lazyTool(loadUtilityTools, 'UpsideDownTextTool');
const RegexLibraryTool = lazyTool(loadDevDiffRegexJwt, 'RegexLibraryTool');
const RegexUtilTool = lazyTool(loadDevDiffRegexJwt, 'RegexUtilTool');
const DiffCheckerTool = lazyTool(loadDevDiffRegexJwt, 'DiffCheckerTool');
const JwtDecoderTool = lazyTool(loadDevDiffRegexJwt, 'JwtDecoderTool');
const JwtGeneratorTool = lazyTool(loadDevDiffRegexJwt, 'JwtGeneratorTool');
const HashGeneratorTool = lazyTool(loadDevDiffRegexJwt, 'HashGeneratorTool');
const FileHashTool = lazyTool(loadDevDiffRegexJwt, 'FileHashTool');
const IdGeneratorTool = lazyTool(loadDevDiffRegexJwt, 'IdGeneratorTool');
const TotpGeneratorTool = lazyTool(loadDevDiffRegexJwt, 'TotpGeneratorTool');
const CryptoKeyGenTool = lazyTool(loadDevDiffRegexJwt, 'CryptoKeyGenTool');
const Base64EncoderTool = lazyTool(loadDevEncoding, 'Base64EncoderTool');
const Base64DecoderTool = lazyTool(loadDevEncoding, 'Base64DecoderTool');
const TextEncodingTool = lazyTool(loadDevEncoding, 'TextEncodingTool');
const UnicodeInspectorTool = lazyTool(loadDevEncoding, 'UnicodeInspectorTool');
const WhitespaceVisualizerTool = lazyTool(loadDevEncoding, 'WhitespaceVisualizerTool');
const HexViewerTool = lazyTool(loadDevEncoding, 'HexViewerTool');
const NumberBaseConverterTool = lazyTool(loadDevEncoding, 'NumberBaseConverterTool');
const AsciiTableTool = lazyTool(loadDevEncoding, 'AsciiTableTool');
const CaseConverterTool = lazyTool(loadDevEncoding, 'CaseConverterTool');
const SqlFormatterTool = lazyTool(loadDevCodeFormat, 'SqlFormatterTool');
const SqlInsertInGeneratorTool = lazyTool(loadDevCodeFormat, 'SqlInsertInGeneratorTool');
const YamlFormatterTool = lazyTool(loadDevCodeFormat, 'YamlFormatterTool');
const XmlFormatterTool = lazyTool(loadDevCodeFormat, 'XmlFormatterTool');
const HtmlCssFormatTool = lazyTool(loadDevCodeFormat, 'HtmlCssFormatTool');
const WebPlaygroundTool = lazyTool(loadDevCodeFormat, 'WebPlaygroundTool');
const JsPlaygroundTool = lazyTool(loadDevCodeFormat, 'JsPlaygroundTool');
const MockJsonTool = lazyTool(loadDevCodeFormat, 'MockJsonTool');
const CronHelperTool = lazyTool(loadDevCodeFormat, 'CronHelperTool');
const UnixTimestampMiniTool = lazyTool(loadDevCodeFormat, 'UnixTimestampMiniTool');
const CodeToImageTool = lazyTool(loadDevCodeFormat, 'CodeToImageTool');
const OgImageMakerTool = lazyTool(loadDevCodeFormat, 'OgImageMakerTool');
const UrlSuiteTool = lazyTool(loadDevWebNetGit, 'UrlSuiteTool');
const HttpClientTool = lazyTool(loadDevWebNetGit, 'HttpClientTool');
const RequestCodeGenTool = lazyTool(loadDevWebNetGit, 'RequestCodeGenTool');
const HttpReferenceTool = lazyTool(loadDevWebNetGit, 'HttpReferenceTool');
const BrowserUaKeyboardTool = lazyTool(loadDevWebNetGit, 'BrowserUaKeyboardTool');
const GitSuiteTool = lazyTool(loadDevWebNetGit, 'GitSuiteTool');
const NetworkChmodTool = lazyTool(loadDevWebNetGit, 'NetworkChmodTool');
const CssDesignMathTool = lazyTool(loadDevWebNetGit, 'CssDesignMathTool');
const MarkdownEditorPreviewTool = lazyTool(loadTextMarkdown, 'MarkdownEditorPreviewTool');
const MarkdownHtmlConvertTool = lazyTool(loadTextMarkdown, 'MarkdownHtmlConvertTool');
const MarkdownUtilityTool = lazyTool(loadTextMarkdown, 'MarkdownUtilityTool');
const MarkdownDiffTool = lazyTool(loadTextMarkdown, 'MarkdownDiffTool');
const TextAnalysisTool = lazyTool(loadTextAnalysis, 'TextAnalysisTool');
const DuplicateAnalysisTool = lazyTool(loadTextAnalysis, 'DuplicateAnalysisTool');
const LoremIpsumTool = lazyTool(loadTextAnalysis, 'LoremIpsumTool');
const AllCaseConverterTool = lazyTool(loadTextAnalysis, 'AllCaseConverterTool');
const TextCleanerTool = lazyTool(loadTextTransform, 'TextCleanerTool');
const LineTransformTool = lazyTool(loadTextTransform, 'LineTransformTool');
const FindReplaceTool = lazyTool(loadTextTransform, 'FindReplaceTool');
const TextExtractorTool = lazyTool(loadTextTransform, 'TextExtractorTool');
const TextDiffTool = lazyTool(loadTextTransform, 'TextDiffTool');
const FancyTextGeneratorTool = lazyTool(loadTextFancyCrypto, 'FancyTextGeneratorTool');
const TextRedactorTool = lazyTool(loadTextFancyCrypto, 'TextRedactorTool');
const TextCryptoTool = lazyTool(loadTextFancyCrypto, 'TextCryptoTool');
const GradientGeneratorTool = lazyTool(loadDesignColorGradient, 'GradientGeneratorTool');
const PaletteGeneratorTool = lazyTool(loadDesignColorGradient, 'PaletteGeneratorTool');
const ShadowGeneratorTool = lazyTool(loadDesignColorGradient, 'ShadowGeneratorTool');
const BorderRadiusTool = lazyTool(loadDesignColorGradient, 'BorderRadiusTool');
const TextShadowGeneratorTool = lazyTool(loadDesignColorGradient, 'TextShadowGeneratorTool');
const GlassmorphismGeneratorTool = lazyTool(loadDesignColorGradient, 'GlassmorphismGeneratorTool');
const NeumorphismGeneratorTool = lazyTool(loadDesignColorGradient, 'NeumorphismGeneratorTool');
const NeoBrutalismGeneratorTool = lazyTool(loadDesignColorGradient, 'NeoBrutalismGeneratorTool');
const CssButtonGeneratorTool = lazyTool(loadDesignColorGradient, 'CssButtonGeneratorTool');
const CssBlobGeneratorTool = lazyTool(loadDesignColorGradient, 'CssBlobGeneratorTool');
const CssNoiseGeneratorTool = lazyTool(loadDesignColorGradient, 'CssNoiseGeneratorTool');
const SvgToolsSuite = lazyTool(loadDesignSvgTypeLayout, 'SvgToolsSuite');
const FontInspectorTool = lazyTool(loadDesignSvgTypeLayout, 'FontInspectorTool');
const TypeScaleTool = lazyTool(loadDesignSvgTypeLayout, 'TypeScaleTool');
const FontPairingTool = lazyTool(loadDesignSvgTypeLayout, 'FontPairingTool');
const SpacingCalculatorTool = lazyTool(loadDesignSvgTypeLayout, 'SpacingCalculatorTool');
const ResponsiveFontCalculatorTool = lazyTool(loadDesignSvgTypeLayout, 'ResponsiveFontCalculatorTool');
const AspectRatioTool = lazyTool(loadDesignSvgTypeLayout, 'AspectRatioTool');
const DpiCalculatorTool = lazyTool(loadDesignSvgTypeLayout, 'DpiCalculatorTool');
const FileInspectorTool = lazyTool(loadFilesSuite, 'FileInspectorTool');
const FolderSizeAnalyzerTool = lazyTool(loadFilesSuite, 'FolderSizeAnalyzerTool');
const BatchRenameTool = lazyTool(loadFilesSuite, 'BatchRenameTool');
const DuplicateFilesTool = lazyTool(loadFilesSuite, 'DuplicateFilesTool');
const FileCompareTool = lazyTool(loadFilesSuite, 'FileCompareTool');
const ArchiveBrowserTool = lazyTool(loadFilesSuite, 'ArchiveBrowserTool');
const FileCryptoTool = lazyTool(loadFilesSuite, 'FileCryptoTool');
const ScientificCalculatorTool = lazyTool(loadUtilCalcMath, 'ScientificCalculatorTool');
const DedicatedUnitConverterTool = lazyTool(loadUtilCalcMath, 'DedicatedUnitConverterTool');
const PercentRatioTool = lazyTool(loadUtilCalcMath, 'PercentRatioTool');
const MathToolkit = lazyTool(loadUtilCalcMath, 'MathToolkit');
const NumberWordsRomanTool = lazyTool(loadUtilCalcMath, 'NumberWordsRomanTool');
const CompoundInterestTool = lazyTool(loadUtilFinanceLifestyle, 'CompoundInterestTool');
const InvestmentCalcSuite = lazyTool(loadUtilFinanceLifestyle, 'InvestmentCalcSuite');
const LoanCalcSuite = lazyTool(loadUtilFinanceLifestyle, 'LoanCalcSuite');
const ShoppingTaxSuite = lazyTool(loadUtilFinanceLifestyle, 'ShoppingTaxSuite');
const SalaryFreelanceSuite = lazyTool(loadUtilFinanceLifestyle, 'SalaryFreelanceSuite');
const HealthEverydaySuite = lazyTool(loadUtilFinanceLifestyle, 'HealthEverydaySuite');
const TimeDurationTool = lazyTool(loadUtilDateTimeAudio, 'TimeDurationTool');
const DateDiffWorkingAgeSuite = lazyTool(loadUtilDateTimeAudio, 'DateDiffWorkingAgeSuite');
const DateFormatWeekRelativeSuite = lazyTool(loadUtilDateTimeAudio, 'DateFormatWeekRelativeSuite');
const WorldClockTimezoneSuite = lazyTool(loadUtilDateTimeAudio, 'WorldClockTimezoneSuite');
const StopwatchTimerPomodoroSuite = lazyTool(loadUtilDateTimeAudio, 'StopwatchTimerPomodoroSuite');
const WebAudioToolsSuite = lazyTool(loadUtilDateTimeAudio, 'WebAudioToolsSuite');
const WifiVcardQrTool = lazyTool(loadUtilQrBarcodeRandom, 'WifiVcardQrTool');
const QrScannerTool = lazyTool(loadUtilQrBarcodeRandom, 'QrScannerTool');
const BarcodeGeneratorSuite = lazyTool(loadUtilQrBarcodeRandom, 'BarcodeGeneratorSuite');
const RandomGeneratorsSuite = lazyTool(loadUtilQrBarcodeRandom, 'RandomGeneratorsSuite');
const BusinessDocumentStudio = lazyTool(loadBusinessSuite, 'BusinessDocumentStudio');
const BusinessMathSuite = lazyTool(loadBusinessSuite, 'BusinessMathSuite');
const SocialImageStudioTool = lazyTool(loadSocialSuite, 'SocialImageStudioTool');
const SocialCharCounterTool = lazyTool(loadSocialSuite, 'SocialCharCounterTool');
const CaptionFormatterTool = lazyTool(loadSocialSuite, 'CaptionFormatterTool');
const HashtagFormatterTool = lazyTool(loadSocialSuite, 'HashtagFormatterTool');
const ThreadSplitterTool = lazyTool(loadSocialSuite, 'ThreadSplitterTool');
const PassphraseGeneratorTool = lazyTool(loadSecuritySuite, 'PassphraseGeneratorTool');
const TokenInspectorTool = lazyTool(loadSecuritySuite, 'TokenInspectorTool');
const RandomHexTool = lazyTool(loadSecuritySuite, 'RandomHexTool');
const RandomBase64KeyTool = lazyTool(loadSecuritySuite, 'RandomBase64KeyTool');
const PinGeneratorTool = lazyTool(loadSecuritySuite, 'PinGeneratorTool');
const AudioInspectorWaveformTool = lazyTool(loadMediaAudio, 'AudioInspectorWaveformTool');
const AudioSpectrogramTool = lazyTool(loadMediaAudio, 'AudioSpectrogramTool');
const AudioDspSuiteTool = lazyTool(loadMediaAudio, 'AudioDspSuiteTool');
const AudioJoinerTool = lazyTool(loadMediaAudio, 'AudioJoinerTool');
const AudioSynthSuiteTool = lazyTool(loadMediaAudio, 'AudioSynthSuiteTool');
const VideoInspectorTool = lazyTool(loadMediaVideo, 'VideoInspectorTool');
const VideoFrameExtractorTool = lazyTool(loadMediaVideo, 'VideoFrameExtractorTool');
const VideoThumbnailsTool = lazyTool(loadMediaVideo, 'VideoThumbnailsTool');
const VideoToGifTool = lazyTool(loadMediaVideo, 'VideoToGifTool');
const VideoProcessorTool = lazyTool(loadMediaVideo, 'VideoProcessorTool');
const ScreenWebcamRecorderTool = lazyTool(loadMediaVideo, 'ScreenWebcamRecorderTool');
const VoiceRecorderTool = lazyTool(loadMediaVideo, 'VoiceRecorderTool');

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
  const { t, tCat } = useI18n();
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
      case 'file-inspector':
        return <FileInspectorTool mode="inspector" initialPayload={payload} onRecordFile={record} />;
      case 'file-type-detector':
        return <FileInspectorTool mode="type-detector" initialPayload={payload} onRecordFile={record} />;
      case 'file-size-analyzer':
        return <FolderSizeAnalyzerTool mode="size" />;
      case 'folder-inspector':
        return <FolderSizeAnalyzerTool mode="folder" />;
      case 'batch-rename':
        return <BatchRenameTool onRecordFile={record} />;
      case 'duplicate-files':
        return <DuplicateFilesTool />;
      case 'file-compare':
        return <FileCompareTool />;
      case 'zip-browser':
        return <ArchiveBrowserTool onRecordFile={record} />;
      case 'encrypt-file':
        return <FileCryptoTool mode="encrypt" onRecordFile={record} />;
      case 'decrypt-file':
        return <FileCryptoTool mode="decrypt" onRecordFile={record} />;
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
      case 'regex-library':
        return <RegexLibraryTool />;
      case 'regex-escape':
        return <RegexUtilTool mode="escape" />;
      case 'regex-splitter':
        return <RegexUtilTool mode="splitter" />;
      case 'regex-match-extractor':
        return <RegexUtilTool mode="extractor" />;
      case 'diff-checker':
        return <DiffCheckerTool />;
      case 'jwt-decoder':
        return <JwtDecoderTool />;
      case 'jwt-generator':
        return <JwtGeneratorTool />;
      case 'hash-generator':
        return <HashGeneratorTool />;
      case 'file-hash':
        return <FileHashTool onRecordFile={record} />;
      case 'uuid-generator':
        return <IdGeneratorTool mode="uuid" />;
      case 'nanoid-generator':
        return <IdGeneratorTool mode="nanoid" />;
      case 'random-string':
        return <IdGeneratorTool mode="random-string" />;
      case 'secret-generator':
        return <IdGeneratorTool mode="secret" />;
      case 'totp-generator':
        return <TotpGeneratorTool />;
      case 'key-pair-generator':
        return <CryptoKeyGenTool mode="key-pair" />;
      case 'ssh-key-generator':
        return <CryptoKeyGenTool mode="ssh-key" />;
      case 'rsa-key-generator':
        return <CryptoKeyGenTool mode="rsa-key" />;
      case 'base64':
        return <Base64EncoderTool initialPayload={payload} onRecordFile={record} />;
      case 'base64-decode':
        return <Base64DecoderTool />;
      case 'base32-encoder':
        return <TextEncodingTool mode="base32" />;
      case 'url-encoder':
        return <TextEncodingTool mode="url-encode" />;
      case 'url-decoder':
        return <TextEncodingTool mode="url-decode" />;
      case 'html-entities':
        return <TextEncodingTool mode="html-encode" />;
      case 'html-decode':
        return <TextEncodingTool mode="html-decode" />;
      case 'hex-encoder':
        return <TextEncodingTool mode="hex-encode" />;
      case 'hex-decoder':
        return <TextEncodingTool mode="hex-decode" />;
      case 'binary-converter':
        return <TextEncodingTool mode="binary" />;
      case 'ascii-converter':
        return <TextEncodingTool mode="ascii" />;
      case 'octal-converter':
        return <TextEncodingTool mode="octal" />;
      case 'unicode-converter':
        return <TextEncodingTool mode="unicode-escape" />;
      case 'code-point-converter':
        return <TextEncodingTool mode="code-point" />;
      case 'rot13':
        return <TextEncodingTool mode="rot13" />;
      case 'morse-code':
        return <TextEncodingTool mode="morse" />;
      case 'unicode-inspector':
        return <UnicodeInspectorTool />;
      case 'whitespace-visualizer':
        return <WhitespaceVisualizerTool />;
      case 'hex-viewer':
        return <HexViewerTool onRecordFile={record} />;
      case 'number-base-converter':
        return <NumberBaseConverterTool />;
      case 'ascii-table':
        return <AsciiTableTool />;
      case 'camel-case':
        return <CaseConverterTool mode="camel" />;
      case 'pascal-case':
        return <CaseConverterTool mode="pascal" />;
      case 'snake-case':
        return <CaseConverterTool mode="snake" />;
      case 'kebab-case':
        return <CaseConverterTool mode="kebab" />;
      case 'slug-generator':
        return <CaseConverterTool mode="slug" />;
      case 'constant-case':
        return <CaseConverterTool mode="constant" />;
      case 'dot-case':
        return <CaseConverterTool mode="dot" />;
      case 'path-case':
        return <CaseConverterTool mode="path" />;
      case 'lowercase':
        return <CaseConverterTool mode="lower" />;
      case 'uppercase':
        return <CaseConverterTool mode="upper" />;
      case 'title-case':
        return <CaseConverterTool mode="title" />;
      case 'sentence-case':
        return <CaseConverterTool mode="sentence" />;
      case 'sql-formatter':
        return <SqlFormatterTool mode="format" />;
      case 'sql-minifier':
        return <SqlFormatterTool mode="minify" />;
      case 'sql-insert-generator':
        return <SqlInsertInGeneratorTool mode="insert" />;
      case 'sql-in-clause':
        return <SqlInsertInGeneratorTool mode="in-clause" />;
      case 'yaml-formatter':
        return <YamlFormatterTool />;
      case 'xml-formatter':
        return <XmlFormatterTool mode="format" />;
      case 'xml-validator':
        return <XmlFormatterTool mode="validate" />;
      case 'html-formatter':
        return <HtmlCssFormatTool lang="html" mode="format" />;
      case 'html-minifier':
        return <HtmlCssFormatTool lang="html" mode="minify" />;
      case 'css-formatter':
        return <HtmlCssFormatTool lang="css" mode="format" />;
      case 'css-minifier':
        return <HtmlCssFormatTool lang="css" mode="minify" />;
      case 'html-playground':
        return <WebPlaygroundTool mode="html" />;
      case 'css-playground':
        return <WebPlaygroundTool mode="css" />;
      case 'javascript-playground':
        return <JsPlaygroundTool />;
      case 'mock-json':
        return <MockJsonTool />;
      case 'cron-helper':
        return <CronHelperTool />;
      case 'unix-timestamp':
        return <UnixTimestampMiniTool />;
      case 'code-to-image':
        return <CodeToImageTool />;
      case 'og-image-maker':
        return <OgImageMakerTool />;
      case 'url-parser':
        return <UrlSuiteTool mode="parser" />;
      case 'url-cleaner':
        return <UrlSuiteTool mode="url-cleaner" />;
      case 'utm-cleaner':
        return <UrlSuiteTool mode="utm-cleaner" />;
      case 'query-string-builder':
        return <UrlSuiteTool mode="query-builder" />;
      case 'query-string-parser':
        return <UrlSuiteTool mode="query-parser" />;
      case 'utm-builder':
        return <UrlSuiteTool mode="utm-builder" />;
      case 'http-client':
        return <HttpClientTool />;
      case 'curl-converter':
        return <RequestCodeGenTool mode="curl-converter" />;
      case 'curl-generator':
        return <RequestCodeGenTool mode="curl" />;
      case 'fetch-generator':
        return <RequestCodeGenTool mode="fetch" />;
      case 'axios-generator':
        return <RequestCodeGenTool mode="axios" />;
      case 'httpie-generator':
        return <RequestCodeGenTool mode="httpie" />;
      case 'http-status':
        return <HttpReferenceTool mode="status" />;
      case 'http-headers-reference':
        return <HttpReferenceTool mode="headers" />;
      case 'mime-lookup':
        return <HttpReferenceTool mode="mime" />;
      case 'user-agent':
        return <BrowserUaKeyboardTool mode="ua" />;
      case 'browser-info':
        return <BrowserUaKeyboardTool mode="browser" />;
      case 'keyboard-tester':
        return <BrowserUaKeyboardTool mode="keyboard" />;
      case 'git-commands':
        return <GitSuiteTool mode="commands" />;
      case 'gitignore-generator':
        return <GitSuiteTool mode="gitignore" />;
      case 'conventional-commit':
        return <GitSuiteTool mode="commit" />;
      case 'git-branch-name':
        return <GitSuiteTool mode="branch" />;
      case 'semver-calculator':
        return <GitSuiteTool mode="semver-calc" />;
      case 'semver-parser':
        return <GitSuiteTool mode="semver-parse" />;
      case 'github-url-parser':
        return <GitSuiteTool mode="github-url" />;
      case 'subnet-calculator':
        return <NetworkChmodTool mode="subnet" />;
      case 'cidr-splitter':
        return <NetworkChmodTool mode="splitter" />;
      case 'ip-range-to-cidr':
        return <NetworkChmodTool mode="range-to-cidr" />;
      case 'ipv6-calculator':
        return <NetworkChmodTool mode="ipv6" />;
      case 'ip-converter':
        return <NetworkChmodTool mode="ip-convert" />;
      case 'chmod-calculator':
        return <NetworkChmodTool mode="chmod" />;
      case 'contrast-checker':
        return <CssDesignMathTool mode="contrast" />;
      case 'clamp-generator':
        return <CssDesignMathTool mode="clamp" />;
      case 'px-to-rem':
        return <CssDesignMathTool mode="px-rem" />;
      case 'viewport-calculator':
        return <CssDesignMathTool mode="viewport" />;
      case 'grid-calculator':
        return <CssDesignMathTool mode="grid" />;
      case 'golden-ratio':
        return <CssDesignMathTool mode="golden" />;
      case 'timestamp-converter':
        return <TimestampConverterTool initialPayload={payload} />;
      case 'base64-hash':
        return <Base64HashTool />;
      case 'password-generator':
        return <PasswordGeneratorTool />;
      case 'passphrase-generator':
        return <PassphraseGeneratorTool />;
      case 'token-inspector':
        return <TokenInspectorTool />;
      case 'random-hex':
        return <RandomHexTool />;
      case 'random-base64':
        return <RandomBase64KeyTool />;
      case 'pin-generator':
        return <PinGeneratorTool />;
      case 'exif-viewer':
        return <ImageMetadataTool initialPayload={payload} onRecordFile={record} />;
      case 'exif-remover':
        return <ImageMetadataTool stripDefault initialPayload={payload} onRecordFile={record} />;
      case 'unit-converter':
        return <UnitConverterTool />;
      case 'scientific-calculator-pro':
        return <ScientificCalculatorTool pro />;
      case 'scientific-calculator':
        return <ScientificCalculatorTool pro={false} />;
      case 'length-converter':
        return <DedicatedUnitConverterTool category="length" />;
      case 'weight-converter':
        return <DedicatedUnitConverterTool category="weight" />;
      case 'temperature-converter':
        return <DedicatedUnitConverterTool category="temperature" />;
      case 'speed-converter':
        return <DedicatedUnitConverterTool category="speed" />;
      case 'area-converter':
        return <DedicatedUnitConverterTool category="area" />;
      case 'volume-converter':
        return <DedicatedUnitConverterTool category="volume" />;
      case 'bytes-converter':
        return <DedicatedUnitConverterTool category="bytes" />;
      case 'percentage-calculator':
        return <PercentRatioTool mode="percentage" />;
      case 'percentage-change':
        return <PercentRatioTool mode="change" />;
      case 'ratio-calculator':
        return <PercentRatioTool mode="ratio" />;
      case 'proportion-calculator':
        return <PercentRatioTool mode="proportion" />;
      case 'average-calculator':
        return <PercentRatioTool mode="average" />;
      case 'weighted-average':
        return <PercentRatioTool mode="weighted" />;
      case 'prime-checker':
        return <MathToolkit mode="prime" />;
      case 'gcd-lcm':
        return <MathToolkit mode="gcd-lcm" />;
      case 'factorial-calculator':
        return <MathToolkit mode="factorial" />;
      case 'exponent-calculator':
        return <MathToolkit mode="exponent" />;
      case 'logarithm-calculator':
        return <MathToolkit mode="log" />;
      case 'modulo-calculator':
        return <MathToolkit mode="modulo" />;
      case 'quadratic-solver':
        return <MathToolkit mode="quadratic" />;
      case 'fraction-calculator':
        return <MathToolkit mode="fraction" />;
      case 'resolution-calculator':
        return <MathToolkit mode="resolution" />;
      case 'roman-numerals':
        return <NumberWordsRomanTool mode="roman" />;
      case 'number-to-words':
        return <NumberWordsRomanTool mode="words" />;
      case 'amount-in-words':
        return <NumberWordsRomanTool mode="amount" />;
      case 'compound-interest':
        return <CompoundInterestTool />;
      case 'simple-interest':
        return <InvestmentCalcSuite mode="simple" />;
      case 'cagr-calculator':
        return <InvestmentCalcSuite mode="cagr" />;
      case 'sip-calculator':
        return <InvestmentCalcSuite mode="sip" />;
      case 'inflation-calculator':
        return <InvestmentCalcSuite mode="inflation" />;
      case 'savings-goal':
        return <InvestmentCalcSuite mode="savings" />;
      case 'rule-of-72':
        return <InvestmentCalcSuite mode="rule72" />;
      case 'roi-calculator':
        return <InvestmentCalcSuite mode="roi" />;
      case 'loan-calculator':
        return <LoanCalcSuite mode="loan" />;
      case 'emi-calculator':
        return <LoanCalcSuite mode="emi" />;
      case 'mortgage-calculator':
        return <LoanCalcSuite mode="mortgage" />;
      case 'discount-calculator':
        return <ShoppingTaxSuite mode="discount" />;
      case 'tip-calculator':
        return <ShoppingTaxSuite mode="tip" />;
      case 'split-bill':
        return <ShoppingTaxSuite mode="split" />;
      case 'unit-price':
        return <ShoppingTaxSuite mode="unit-price" />;
      case 'vat-calculator':
        return <ShoppingTaxSuite mode="vat" />;
      case 'salary-calculator':
        return <SalaryFreelanceSuite mode="salary" />;
      case 'freelance-rate-calculator':
        return <SalaryFreelanceSuite mode="freelance" />;
      case 'bmi-calculator':
        return <HealthEverydaySuite mode="bmi" />;
      case 'calorie-calculator':
        return <HealthEverydaySuite mode="calorie" />;
      case 'pace-calculator':
        return <HealthEverydaySuite mode="pace" />;
      case 'fuel-cost-calculator':
        return <HealthEverydaySuite mode="fuel" />;
      case 'electricity-cost-calculator':
        return <HealthEverydaySuite mode="electricity" />;
      case 'time-calculator':
        return <TimeDurationTool mode="time" />;
      case 'duration-calculator':
        return <TimeDurationTool mode="duration" />;
      case 'date-difference':
        return <DateDiffWorkingAgeSuite mode="diff" />;
      case 'working-days':
        return <DateDiffWorkingAgeSuite mode="working" />;
      case 'add-days':
        return <DateDiffWorkingAgeSuite mode="add" />;
      case 'age-calculator':
        return <DateDiffWorkingAgeSuite mode="age" />;
      case 'week-number':
        return <DateFormatWeekRelativeSuite mode="week" />;
      case 'iso-8601-formatter':
        return <DateFormatWeekRelativeSuite mode="iso" />;
      case 'relative-time':
        return <DateFormatWeekRelativeSuite mode="relative" />;
      case 'countdown-timer':
        return <DateFormatWeekRelativeSuite mode="countdown" />;
      case 'timezone-converter':
        return <WorldClockTimezoneSuite mode="timezone" />;
      case 'world-clock':
        return <WorldClockTimezoneSuite mode="world-clock" />;
      case 'stopwatch':
        return <StopwatchTimerPomodoroSuite mode="stopwatch" />;
      case 'timer':
        return <StopwatchTimerPomodoroSuite mode="timer" />;
      case 'pomodoro-timer':
        return <StopwatchTimerPomodoroSuite mode="pomodoro" />;
      case 'tone-generator':
        return <WebAudioToolsSuite mode="tone" />;
      case 'noise-generator':
        return <WebAudioToolsSuite mode="noise" />;
      case 'metronome':
        return <WebAudioToolsSuite mode="metronome" />;
      case 'wifi-qr':
        return <WifiVcardQrTool mode="wifi" />;
      case 'vcard-qr':
        return <WifiVcardQrTool mode="vcard" />;
      case 'qr-scanner':
        return <QrScannerTool />;
      case 'barcode-generator':
        return <BarcodeGeneratorSuite defaultFmt="CODE39" />;
      case 'ean-barcode':
        return <BarcodeGeneratorSuite defaultFmt="EAN13" />;
      case 'upc-barcode':
        return <BarcodeGeneratorSuite defaultFmt="UPCA" />;
      case 'random-number':
        return <RandomGeneratorsSuite mode="number" />;
      case 'random-color':
        return <RandomGeneratorsSuite mode="color" />;
      case 'random-name':
        return <RandomGeneratorsSuite mode="name" />;
      case 'random-picker':
        return <RandomGeneratorsSuite mode="picker" />;
      case 'dice-roller':
        return <RandomGeneratorsSuite mode="dice" />;
      case 'word-counter':
        return <WordCounterTool initialPayload={payload} />;
      case 'upside-down-text':
        return <UpsideDownTextTool initialPayload={payload} />;
      case 'markdown-editor':
        return <MarkdownEditorPreviewTool mode="editor" initialPayload={payload} onRecordFile={record} />;
      case 'markdown-preview':
        return <MarkdownEditorPreviewTool mode="preview" initialPayload={payload} onRecordFile={record} />;
      case 'markdown-to-html':
        return <MarkdownHtmlConvertTool mode="md-to-html" />;
      case 'html-to-markdown':
        return <MarkdownHtmlConvertTool mode="html-to-md" />;
      case 'markdown-toc':
        return <MarkdownUtilityTool mode="toc" />;
      case 'markdown-link-extractor':
        return <MarkdownUtilityTool mode="links" />;
      case 'markdown-formatter':
        return <MarkdownUtilityTool mode="formatter" />;
      case 'markdown-diff':
        return <MarkdownDiffTool />;
      case 'text-analyzer':
        return <TextAnalysisTool mode="analyzer" />;
      case 'character-counter':
        return <TextAnalysisTool mode="characters" />;
      case 'reading-time':
        return <TextAnalysisTool mode="reading-time" />;
      case 'sentence-counter':
        return <TextAnalysisTool mode="sentences" />;
      case 'paragraph-counter':
        return <TextAnalysisTool mode="paragraphs" />;
      case 'line-counter':
        return <TextAnalysisTool mode="lines" />;
      case 'duplicate-word-finder':
        return <DuplicateAnalysisTool mode="words" />;
      case 'repeated-phrase-finder':
        return <DuplicateAnalysisTool mode="phrases" />;
      case 'lorem-ipsum':
        return <LoremIpsumTool />;
      case 'case-converter':
        return <AllCaseConverterTool />;
      case 'text-cleaner':
        return <TextCleanerTool />;
      case 'remove-duplicate-lines':
        return <LineTransformTool mode="dedupe" />;
      case 'sort-lines':
        return <LineTransformTool mode="sort" />;
      case 'reverse-lines':
        return <LineTransformTool mode="reverse" />;
      case 'remove-empty-lines':
        return <LineTransformTool mode="remove-empty" />;
      case 'shuffle-lines':
        return <LineTransformTool mode="shuffle" />;
      case 'trim-whitespace':
        return <LineTransformTool mode="trim" />;
      case 'remove-extra-spaces':
        return <LineTransformTool mode="collapse-spaces" />;
      case 'line-numbers':
        return <LineTransformTool mode="line-numbers" />;
      case 'strip-html-tags':
        return <LineTransformTool mode="strip-html" />;
      case 'smart-quotes':
        return <LineTransformTool mode="smart-quotes" />;
      case 'text-diff':
        return <TextDiffTool />;
      case 'find-replace':
        return <FindReplaceTool />;
      case 'extract-urls':
        return <TextExtractorTool mode="urls" />;
      case 'extract-emails':
        return <TextExtractorTool mode="emails" />;
      case 'extract-hashtags':
        return <TextExtractorTool mode="hashtags" />;
      case 'extract-mentions':
        return <TextExtractorTool mode="mentions" />;
      case 'extract-numbers':
        return <TextExtractorTool mode="numbers" />;
      case 'extract-phone-numbers':
        return <TextExtractorTool mode="phones" />;
      case 'fancy-text-generator':
        return <FancyTextGeneratorTool mode="all" />;
      case 'bold-text-generator':
        return <FancyTextGeneratorTool mode="bold" />;
      case 'italic-text-generator':
        return <FancyTextGeneratorTool mode="italic" />;
      case 'cursive-text-generator':
        return <FancyTextGeneratorTool mode="cursive" />;
      case 'strikethrough-text':
        return <FancyTextGeneratorTool mode="strike" />;
      case 'small-caps-text':
        return <FancyTextGeneratorTool mode="small-caps" />;
      case 'bubble-text':
        return <FancyTextGeneratorTool mode="bubble" />;
      case 'fancy-to-plain-text':
        return <FancyTextGeneratorTool mode="to-plain" />;
      case 'text-redactor':
        return <TextRedactorTool />;
      case 'encrypt-text':
        return <TextCryptoTool mode="encrypt" />;
      case 'decrypt-text':
        return <TextCryptoTool mode="decrypt" />;
      case 'qr-generator':
        return <QrCodeTool initialPayload={payload} />;
      case 'color-picker':
        return <ColorPickerTool initialPayload={payload} />;
      case 'gradient-generator':
        return <GradientGeneratorTool />;
      case 'palette-generator':
        return <PaletteGeneratorTool />;
      case 'css-shadow':
        return <ShadowGeneratorTool />;
      case 'border-radius':
        return <BorderRadiusTool />;
      case 'text-shadow-generator':
        return <TextShadowGeneratorTool />;
      case 'glassmorphism-generator':
        return <GlassmorphismGeneratorTool />;
      case 'neumorphism-generator':
        return <NeumorphismGeneratorTool />;
      case 'neo-brutalism-generator':
        return <NeoBrutalismGeneratorTool />;
      case 'css-button-generator':
        return <CssButtonGeneratorTool />;
      case 'css-blob-generator':
        return <CssBlobGeneratorTool />;
      case 'css-noise-generator':
        return <CssNoiseGeneratorTool />;
      case 'svg-tools':
        return <SvgToolsSuite mode="viewer" />;
      case 'svg-optimizer':
        return <SvgToolsSuite mode="optimizer" />;
      case 'svg-inspector':
        return <SvgToolsSuite mode="inspector" />;
      case 'font-inspector':
        return <FontInspectorTool />;
      case 'type-scale':
        return <TypeScaleTool />;
      case 'font-pairing':
        return <FontPairingTool />;
      case 'spacing-calculator':
        return <SpacingCalculatorTool />;
      case 'responsive-font-calculator':
        return <ResponsiveFontCalculatorTool />;
      case 'aspect-ratio':
        return <AspectRatioTool />;
      case 'dpi-calculator':
        return <DpiCalculatorTool />;
      case 'invoice-generator':
        return <InvoiceGeneratorTool />;
      case 'receipt-generator':
        return <BusinessDocumentStudio kind="receipt" />;
      case 'quote-generator':
        return <BusinessDocumentStudio kind="quote" />;
      case 'bill-generator':
        return <BusinessDocumentStudio kind="bill" />;
      case 'expense-report':
        return <BusinessDocumentStudio kind="expense" />;
      case 'packing-slip':
        return <BusinessDocumentStudio kind="packing-slip" />;
      case 'invoice-hours':
        return <BusinessDocumentStudio kind="timesheet" />;
      case 'purchase-order':
        return <BusinessDocumentStudio kind="purchase-order" />;
      case 'proforma-invoice':
        return <BusinessDocumentStudio kind="proforma" />;
      case 'credit-note':
        return <BusinessDocumentStudio kind="credit-note" />;
      case 'profit-margin':
        return <BusinessMathSuite mode="profit-margin" />;
      case 'markup-calculator':
        return <BusinessMathSuite mode="markup" />;
      case 'break-even-calculator':
        return <BusinessMathSuite mode="break-even" />;
      case 'revenue-calculator':
        return <BusinessMathSuite mode="revenue" />;
      case 'commission-calculator':
        return <BusinessMathSuite mode="commission" />;
      case 'roas-calculator':
        return <BusinessMathSuite mode="roas" />;
      case 'conversion-rate':
        return <BusinessMathSuite mode="conversion" />;
      case 'ctr-calculator':
        return <BusinessMathSuite mode="ctr" />;
      case 'cpm-calculator':
        return <BusinessMathSuite mode="cpm" />;
      case 'cpc-calculator':
        return <BusinessMathSuite mode="cpc" />;
      case 'social-image-maker':
        return <SocialImageStudioTool defaultPreset="ig-post" initialPayload={payload} onRecordFile={record} />;
      case 'social-image-resizer':
        return <SocialImageStudioTool defaultPreset="ig-post" initialPayload={payload} onRecordFile={record} />;
      case 'instagram-post-image':
        return <SocialImageStudioTool defaultPreset="ig-post" initialPayload={payload} onRecordFile={record} />;
      case 'instagram-story-image':
        return <SocialImageStudioTool defaultPreset="ig-story" initialPayload={payload} onRecordFile={record} />;
      case 'x-post-image':
        return <SocialImageStudioTool defaultPreset="x-post" initialPayload={payload} onRecordFile={record} />;
      case 'x-header-image':
        return <SocialImageStudioTool defaultPreset="x-header" initialPayload={payload} onRecordFile={record} />;
      case 'linkedin-post-image':
        return <SocialImageStudioTool defaultPreset="li-post" initialPayload={payload} onRecordFile={record} />;
      case 'linkedin-banner-image':
        return <SocialImageStudioTool defaultPreset="li-banner" initialPayload={payload} onRecordFile={record} />;
      case 'youtube-thumbnail-image':
        return <SocialImageStudioTool defaultPreset="yt-thumb" initialPayload={payload} onRecordFile={record} />;
      case 'youtube-banner-image':
        return <SocialImageStudioTool defaultPreset="yt-banner" initialPayload={payload} onRecordFile={record} />;
      case 'profile-picture-maker':
        return <SocialImageStudioTool defaultPreset="pfp" defaultRound initialPayload={payload} onRecordFile={record} />;
      case 'social-char-counter':
        return <SocialCharCounterTool />;
      case 'caption-formatter':
        return <CaptionFormatterTool />;
      case 'line-break-formatter':
        return <CaptionFormatterTool lineBreakOnly />;
      case 'hashtag-formatter':
        return <HashtagFormatterTool />;
      case 'thread-splitter':
        return <ThreadSplitterTool />;
      case 'audio-inspector':
        return <AudioInspectorWaveformTool mode="inspector" initialPayload={payload} onRecordFile={record} />;
      case 'audio-waveform':
        return <AudioInspectorWaveformTool mode="waveform" initialPayload={payload} onRecordFile={record} />;
      case 'audio-spectrogram':
        return <AudioSpectrogramTool initialPayload={payload} onRecordFile={record} />;
      case 'extract-audio':
        return <AudioDspSuiteTool mode="extract-audio" initialPayload={payload} onRecordFile={record} />;
      case 'audio-trimmer':
        return <AudioDspSuiteTool mode="trim" initialPayload={payload} onRecordFile={record} />;
      case 'audio-volume':
        return <AudioDspSuiteTool mode="volume" initialPayload={payload} onRecordFile={record} />;
      case 'audio-fade':
        return <AudioDspSuiteTool mode="fade" initialPayload={payload} onRecordFile={record} />;
      case 'audio-speed':
        return <AudioDspSuiteTool mode="speed" initialPayload={payload} onRecordFile={record} />;
      case 'audio-tempo':
        return <AudioDspSuiteTool mode="tempo" initialPayload={payload} onRecordFile={record} />;
      case 'audio-pitch':
        return <AudioDspSuiteTool mode="pitch" initialPayload={payload} onRecordFile={record} />;
      case 'reverse-audio':
        return <AudioDspSuiteTool mode="reverse" initialPayload={payload} onRecordFile={record} />;
      case 'normalize-audio':
        return <AudioDspSuiteTool mode="normalize" initialPayload={payload} onRecordFile={record} />;
      case 'remove-silence':
        return <AudioDspSuiteTool mode="remove-silence" initialPayload={payload} onRecordFile={record} />;
      case 'stereo-to-mono':
        return <AudioDspSuiteTool mode="stereo-mono" initialPayload={payload} onRecordFile={record} />;
      case 'audio-converter':
        return <AudioDspSuiteTool mode="convert" initialPayload={payload} onRecordFile={record} />;
      case 'audio-joiner':
        return <AudioJoinerTool initialPayload={payload} onRecordFile={record} />;
      case 'frequency-sweep':
        return <AudioSynthSuiteTool mode="sweep" />;
      case 'binaural-beats':
        return <AudioSynthSuiteTool mode="binaural" />;
      case 'dtmf-generator':
        return <AudioSynthSuiteTool mode="dtmf" />;
      case 'video-inspector':
        return <VideoInspectorTool initialPayload={payload} onRecordFile={record} />;
      case 'video-frame-extractor':
        return <VideoFrameExtractorTool initialPayload={payload} onRecordFile={record} />;
      case 'video-thumbnails':
        return <VideoThumbnailsTool initialPayload={payload} onRecordFile={record} />;
      case 'video-to-gif':
        return <VideoToGifTool initialPayload={payload} onRecordFile={record} />;
      case 'video-trim':
        return <VideoProcessorTool mode="trim" initialPayload={payload} onRecordFile={record} />;
      case 'video-crop':
        return <VideoProcessorTool mode="crop" initialPayload={payload} onRecordFile={record} />;
      case 'video-compress':
        return <VideoProcessorTool mode="compress" initialPayload={payload} onRecordFile={record} />;
      case 'video-resize':
        return <VideoProcessorTool mode="resize" initialPayload={payload} onRecordFile={record} />;
      case 'mute-video':
        return <VideoProcessorTool mode="mute" initialPayload={payload} onRecordFile={record} />;
      case 'video-rotate':
        return <VideoProcessorTool mode="rotate" initialPayload={payload} onRecordFile={record} />;
      case 'video-speed':
        return <VideoProcessorTool mode="speed" initialPayload={payload} onRecordFile={record} />;
      case 'video-converter':
        return <VideoProcessorTool mode="convert" initialPayload={payload} onRecordFile={record} />;
      case 'gif-maker-media':
        return <GifTools mode="maker" initialPayload={payload} onRecordFile={record} />;
      case 'screen-recorder':
        return <ScreenWebcamRecorderTool mode="screen" />;
      case 'webcam-recorder':
        return <ScreenWebcamRecorderTool mode="webcam" />;
      case 'voice-recorder':
        return <VoiceRecorderTool />;
      case 'resume-builder':
        return <ResumeBuilderTool />;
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
          <span>{t('common.back')}</span>
        </button>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-[var(--ink-3)] hidden md:inline">
            /tools/{getCanonicalToolSlug(tool.id)}/
          </span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(window.location.href);
              setLinkCopied(true);
              setTimeout(() => setLinkCopied(false), 1200);
            }}
            className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1.5 text-xs font-semibold"
            title="Copy tool URL"
          >
            {linkCopied ? (
              <Check className="h-3.5 w-3.5 text-[var(--success)]" />
            ) : (
              <Link2 className="h-3.5 w-3.5 text-[var(--ink-3)]" />
            )}
            <span className="hidden sm:inline">
              {linkCopied ? t('common.copied') : t('common.copyLink')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onToggleFavorite(tool.id)}
            aria-label={isFavorite ? 'Remove favorite' : 'Add to favorites'}
            className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold"
          >
            <Star
              className={`h-3.5 w-3.5 ${
                isFavorite
                  ? 'fill-[var(--yellow)] text-[var(--ink)]'
                  : 'text-[var(--ink-3)]'
              }`}
            />
            <span>{isFavorite ? t('common.starred') : t('common.star')}</span>
          </button>
        </div>
      </div>

      <div className="glass-panel overflow-hidden print:border-0 print:shadow-none">
        <div className="no-print cat-banner flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--edge)] px-5 sm:px-7 py-4">
          <div className="flex items-center gap-3.5">
            <span className="cat-badge flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]">
              <ToolIcon toolId={tool.id} category={tool.category} className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-[18px] sm:text-[20px] font-extrabold tracking-[-0.02em] text-[var(--ink)]">
                {tool.name}
              </h1>
              <p className="text-[12.5px] text-[var(--ink-2)]">{tool.description}</p>
            </div>
          </div>

          {payload?.detectedNote && (
            <span className="rounded-[8px] bg-[var(--surface)] border border-[var(--edge)] px-3 py-1 text-[11.5px] font-semibold text-[var(--ink)] shadow-[var(--sh-sm)] shrink-0">
              {payload.detectedNote}
            </span>
          )}
        </div>

        <div className="p-5 sm:p-7">
          <Suspense
            fallback={
              <div className="py-12 text-center font-mono text-xs text-[var(--ink-3)]">
                Loading tool workspace…
              </div>
            }
          >
            {renderToolBody()}
          </Suspense>
        </div>

        <div className="no-print flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line-soft)] bg-[var(--surface-2)]/50 px-5 sm:px-7 py-2.5 text-[11.5px] text-[var(--ink-3)]">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <span
              className={`h-2 w-2 rounded-full ${
                tool.implemented ? 'bg-[var(--success)]' : 'bg-[var(--ink-4)]'
              }`}
            />
            <span>
              {tool.name} · {tool.implemented ? t('common.readyLocally') : 'Catalog entry'}
            </span>
          </span>
          <span>{t('common.runsInBrowser')}</span>
        </div>
      </div>

      {/* Below-the-fold Overview, How-to & Local Privacy FAQs */}
      {(() => {
        const seo = buildToolSeoContent(tool, cat);
        return (
          <section className="glass-panel p-5 sm:p-7 space-y-5 no-print">
            <div className="space-y-1.5">
              <h2 className="text-[16px] font-extrabold tracking-tight text-[var(--ink)]">
                About {tool.name}
              </h2>
              <p className="text-[13px] leading-relaxed text-[var(--ink-2)]">{seo.overview}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 border-t border-[var(--line-soft)] pt-4">
              <div className="space-y-2">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                  How to use
                </h3>
                <ol className="list-decimal pl-4 space-y-1.5 text-[12.5px] leading-relaxed text-[var(--ink-2)]">
                  {seo.steps.map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                  Frequently asked questions
                </h3>
                <dl className="space-y-2.5">
                  {seo.faqs.map((item) => (
                    <div key={item.q} className="space-y-0.5">
                      <dt className="text-[12.5px] font-bold text-[var(--ink)]">{item.q}</dt>
                      <dd className="text-[12px] leading-relaxed text-[var(--ink-2)]">{item.a}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </div>
          </section>
        );
      })()}

      {/* Related Tools in Category */}
      {(() => {
        const related = TOOLS.filter(
          (t) => t.category === tool.category && t.id !== tool.id && t.implemented
        ).slice(0, 4);
        if (related.length === 0) return null;
        return (
          <section className="space-y-2.5 no-print">
            <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              {t('common.moreIn', { name: tCat(cat.id, cat.shortName) })}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {related.map((rel) => (
                <RouteLink
                  key={rel.id}
                  to={{ view: 'tool', toolId: rel.id }}
                  onNavigate={() => onOpenTool(rel.id)}
                  className="glass-pill rounded-md p-3 text-left flex items-center gap-2.5 group"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--cat-tint)] border border-[var(--cat-border)] text-[var(--text-primary)] group-hover:bg-[var(--cat)] group-hover:text-[#111110] transition">
                    <ToolIcon toolId={rel.id} category={rel.category} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:underline">
                      {rel.name}
                    </div>
                    <div className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                      /tools/{getCanonicalToolSlug(rel.id)}/
                    </div>
                  </div>
                </RouteLink>
              ))}
            </div>
          </section>
        );
      })()}
    </div>
  );
};
