import * as pdfjsLib from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { PDFDocument } from 'pdf-lib';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

export interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export interface PdfPageInfo {
  pageNumber: number;
  widthPt: number;
  heightPt: number;
  orientation: 'Portrait' | 'Landscape' | 'Square';
  imageOps: number;
}

export interface PdfInspection {
  pageCount: number;
  title: string;
  author: string;
  subject: string;
  keywords: string;
  creator: string;
  producer: string;
  pages: PdfPageInfo[];
  totalImageOps: number;
}

export async function loadPdfJsDoc(bytes: Uint8Array) {
  const copy = new Uint8Array(bytes);
  const task = pdfjsLib.getDocument({ data: copy });
  return task.promise;
}

export async function renderPageToCanvas(
  doc: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  scale = 1.2,
  grayscale = false
): Promise<HTMLCanvasElement> {
  const page = await doc.getPage(pageNumber);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(viewport.width));
  canvas.height = Math.max(1, Math.floor(viewport.height));

  await page.render({ canvas, viewport }).promise;

  if (grayscale) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const lum = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        d[i] = lum;
        d[i + 1] = lum;
        d[i + 2] = lum;
      }
      ctx.putImageData(imgData, 0, 0);
    }
  }

  return canvas;
}

export function canvasToDataBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp' = 'image/png',
  quality = 0.9
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Canvas encode failed'))),
      mimeType,
      quality
    );
  });
}

export async function renderAllThumbnails(
  bytes: Uint8Array,
  targetWidth = 220
): Promise<RenderedPage[]> {
  const doc = await loadPdfJsDoc(bytes);
  const out: RenderedPage[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const baseVp = page.getViewport({ scale: 1 });
    const scale = Math.min(1.2, Math.max(0.2, targetWidth / baseVp.width));
    const canvas = await renderPageToCanvas(doc, i, scale);
    out.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.82),
      width: baseVp.width,
      height: baseVp.height,
    });
  }
  await doc.cleanup();
  return out;
}

export async function extractPdfText(bytes: Uint8Array): Promise<{ pageNumber: number; text: string }[]> {
  const doc = await loadPdfJsDoc(bytes);
  const pages: { pageNumber: number; text: string }[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let lastY: number | null = null;
    let lines = '';
    for (const item of content.items) {
      if (!('str' in item)) continue;
      const y = Array.isArray(item.transform) ? item.transform[5] : null;
      if (lastY !== null && y !== null && Math.abs(y - lastY) > 4) {
        lines += '\n';
      } else if (lines && !lines.endsWith('\n') && !lines.endsWith(' ')) {
        lines += ' ';
      }
      lines += item.str;
      if (y !== null) lastY = y;
    }
    pages.push({ pageNumber: i, text: lines.trim() });
  }
  await doc.cleanup();
  return pages;
}

export async function inspectPdfDetails(bytes: Uint8Array): Promise<PdfInspection> {
  const [pdfLibDoc, pdfJsDoc] = await Promise.all([
    PDFDocument.load(bytes, { ignoreEncryption: true }),
    loadPdfJsDoc(bytes),
  ]);

  const pages: PdfPageInfo[] = [];
  let totalImageOps = 0;

  for (let i = 1; i <= pdfJsDoc.numPages; i++) {
    const page = await pdfJsDoc.getPage(i);
    const vp = page.getViewport({ scale: 1 });
    const ops = await page.getOperatorList();
    let imgOps = 0;
    for (const fn of ops.fnArray) {
      if (
        fn === pdfjsLib.OPS.paintImageXObject ||
        fn === pdfjsLib.OPS.paintInlineImageXObject ||
        fn === pdfjsLib.OPS.paintImageMaskXObject
      ) {
        imgOps++;
      }
    }
    totalImageOps += imgOps;
    const orientation =
      Math.abs(vp.width - vp.height) < 2
        ? 'Square'
        : vp.width > vp.height
          ? 'Landscape'
          : 'Portrait';
    pages.push({
      pageNumber: i,
      widthPt: Math.round(vp.width),
      heightPt: Math.round(vp.height),
      orientation,
      imageOps: imgOps,
    });
  }

  await pdfJsDoc.cleanup();

  return {
    pageCount: pdfLibDoc.getPageCount(),
    title: pdfLibDoc.getTitle() ?? '',
    author: pdfLibDoc.getAuthor() ?? '',
    subject: pdfLibDoc.getSubject() ?? '',
    keywords: pdfLibDoc.getKeywords() ?? '',
    creator: pdfLibDoc.getCreator() ?? '',
    producer: pdfLibDoc.getProducer() ?? '',
    pages,
    totalImageOps,
  };
}

export async function buildPdfFromCanvases(
  canvases: HTMLCanvasElement[],
  quality = 0.82
): Promise<Uint8Array> {
  const out = await PDFDocument.create();
  for (const canvas of canvases) {
    const blob = await canvasToDataBlob(canvas, 'image/jpeg', quality);
    const imgBytes = await blob.arrayBuffer();
    const img = await out.embedJpg(imgBytes);
    const page = out.addPage([canvas.width, canvas.height]);
    page.drawImage(img, {
      x: 0,
      y: 0,
      width: canvas.width,
      height: canvas.height,
    });
  }
  return out.save({ useObjectStreams: true });
}
