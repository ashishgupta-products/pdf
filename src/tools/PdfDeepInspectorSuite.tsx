import React, { useState, useEffect } from 'react';
import { PDFDocument, PDFName } from 'pdf-lib';
import * as pdfjsLib from 'pdfjs-dist';
import { Download } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { loadPdfJsDoc } from './pdfEngine';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

export type InspectorMode =
  | 'structure'
  | 'page-counter'
  | 'dimensions'
  | 'version'
  | 'fonts'
  | 'attachments'
  | 'color-space';

interface AttachmentItem {
  name: string;
  content: Uint8Array;
}

interface FontItem {
  name: string;
  page: number;
}

interface DeepReport {
  version: string;
  linearized: boolean;
  encrypted: boolean;
  tagged: boolean;
  formFields: number;
  pageCount: number;
  pages: {
    page: number;
    widthPt: number;
    heightPt: number;
    paperName: string;
    orientation: string;
    rotation: number;
    annotations: number;
    colorOps: string[];
  }[];
  fonts: FontItem[];
  attachments: AttachmentItem[];
}

function matchPaperName(w: number, h: number): string {
  const min = Math.min(w, h);
  const max = Math.max(w, h);
  const close = (a: number, b: number) => Math.abs(a - b) <= 6;
  if (close(min, 595.28) && close(max, 841.89)) return 'A4';
  if (close(min, 612) && close(max, 792)) return 'US Letter';
  if (close(min, 612) && close(max, 1008)) return 'US Legal';
  if (close(min, 841.89) && close(max, 1190.55)) return 'A3';
  if (close(min, 419.53) && close(max, 595.28)) return 'A5';
  if (close(min, 792) && close(max, 1224)) return 'Tabloid';
  return 'Custom';
}

export const PdfDeepInspectorTool: React.FC<{
  mode: InspectorMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<DeepReport | null>(null);
  const [loading, setLoading] = useState(false);

  const analyze = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setLoading(true);
    try {
      const buf = new Uint8Array(await f.arrayBuffer());
      const headText = new TextDecoder('latin1').decode(buf.slice(0, 2048));
      const verMatch = headText.match(/%PDF-(\d+\.\d+)/);
      const version = verMatch ? verMatch[1] : 'Unknown';
      const linearized = headText.includes('/Linearized');

      const libDoc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const encrypted = libDoc.isEncrypted;
      const tagged = libDoc.catalog.has(PDFName.of('MarkInfo'));
      let formFields = 0;
      try {
        formFields = libDoc.getForm().getFields().length;
      } catch {
        formFields = 0;
      }

      const jsDoc = await loadPdfJsDoc(buf);
      const pages: DeepReport['pages'] = [];
      const fontSet = new Map<string, FontItem>();

      for (let i = 1; i <= jsDoc.numPages; i++) {
        const page = await jsDoc.getPage(i);
        const vp = page.getViewport({ scale: 1 });
        const annots = await page.getAnnotations();
        const ops = await page.getOperatorList();
        const colorSpaces = new Set<string>();

        for (let k = 0; k < ops.fnArray.length; k++) {
          const fn = ops.fnArray[k];
          if (fn === pdfjsLib.OPS.setFillRGBColor || fn === pdfjsLib.OPS.setStrokeRGBColor) {
            colorSpaces.add('RGB');
          } else if (
            fn === pdfjsLib.OPS.setFillCMYKColor ||
            fn === pdfjsLib.OPS.setStrokeCMYKColor
          ) {
            colorSpaces.add('CMYK');
          } else if (fn === pdfjsLib.OPS.setFillGray || fn === pdfjsLib.OPS.setStrokeGray) {
            colorSpaces.add('Gray');
          } else if (fn === pdfjsLib.OPS.setFont) {
            const fontId = ops.argsArray[k]?.[0];
            if (typeof fontId === 'string') {
              let fontName = fontId;
              try {
                if (page.commonObjs.has(fontId)) {
                  const obj = page.commonObjs.get(fontId) as { name?: string } | undefined;
                  if (obj?.name) fontName = obj.name;
                }
              } catch {
                // fallback to fontId
              }
              if (!fontSet.has(fontName)) {
                fontSet.set(fontName, { name: fontName, page: i });
              }
            }
          }
        }

        const libPage = libDoc.getPage(i - 1);
        const w = Math.round(vp.width);
        const h = Math.round(vp.height);
        pages.push({
          page: i,
          widthPt: w,
          heightPt: h,
          paperName: matchPaperName(w, h),
          orientation: Math.abs(w - h) < 2 ? 'Square' : w > h ? 'Landscape' : 'Portrait',
          rotation: libPage.getRotation().angle,
          annotations: annots.length,
          colorOps: Array.from(colorSpaces),
        });
      }

      const rawAttachments = (await jsDoc.getAttachments()) as Record<
        string,
        { filename?: string; content: Uint8Array }
      > | null;
      const attachments: AttachmentItem[] = rawAttachments
        ? Object.entries(rawAttachments).map(([key, val]) => ({
            name: val.filename || key,
            content: val.content,
          }))
        : [];

      await jsDoc.cleanup();

      setReport({
        version,
        linearized,
        encrypted,
        tagged,
        formFields,
        pageCount: jsDoc.numPages,
        pages,
        fonts: Array.from(fontSet.values()),
        attachments,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void analyze(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to inspect internals"
        hint="Inspects PDF version, fonts, color spaces, dimensions, attachments, and structure locally"
        onFiles={(fs) => void analyze(fs[0])}
      />
    );
  }

  if (loading || !report) {
    return (
      <div className="glass-recessed rounded-md p-8 text-center font-mono text-xs text-[var(--text-muted)]">
        INSPECTING {file.name.toUpperCase()}...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-[var(--text-secondary)]">
          {file.name} · {formatBytes(file.size)}
        </span>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setReport(null);
          }}
          className="glass-pill rounded-md px-3 py-1.5 text-xs text-[var(--text-secondary)]"
        >
          Inspect another PDF
        </button>
      </div>

      {/* Summary Cards */}
      {(mode === 'structure' || mode === 'version' || mode === 'page-counter') && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { label: 'PDF Version', value: `PDF ${report.version}` },
            { label: 'Pages', value: String(report.pageCount) },
            { label: 'Encrypted', value: report.encrypted ? 'Yes' : 'No' },
            { label: 'Fast Web View', value: report.linearized ? 'Linearized' : 'Standard' },
            { label: 'Tagged PDF', value: report.tagged ? 'Yes' : 'No' },
            { label: 'Form Fields', value: String(report.formFields) },
            { label: 'Fonts Detected', value: String(report.fonts.length) },
            { label: 'Attachments', value: String(report.attachments.length) },
          ].map((s) => (
            <div key={s.label} className="glass-recessed rounded-md p-3.5">
              <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                {s.label}
              </div>
              <div className="mt-1 font-mono text-sm font-bold text-[var(--text-primary)]">
                {s.value}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Dimensions / Color Space Table */}
      {(mode === 'dimensions' ||
        mode === 'page-counter' ||
        mode === 'color-space' ||
        mode === 'structure') && (
        <div className="glass-recessed rounded-md overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-plate)] font-mono text-[10px] uppercase text-[var(--text-muted)]">
                <th className="px-4 py-2.5">Page</th>
                <th className="px-4 py-2.5">Paper</th>
                <th className="px-4 py-2.5">Size (pt)</th>
                <th className="px-4 py-2.5">Orientation</th>
                <th className="px-4 py-2.5">Rot</th>
                <th className="px-4 py-2.5">Color Spaces</th>
                <th className="px-4 py-2.5">Annots</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)] font-mono text-[11px]">
              {report.pages.map((p) => (
                <tr key={p.page}>
                  <td className="px-4 py-2 font-semibold">{String(p.page).padStart(2, '0')}</td>
                  <td className="px-4 py-2">{p.paperName}</td>
                  <td className="px-4 py-2">
                    {p.widthPt} × {p.heightPt}
                  </td>
                  <td className="px-4 py-2">{p.orientation}</td>
                  <td className="px-4 py-2">{p.rotation}°</td>
                  <td className="px-4 py-2">
                    {p.colorOps.length > 0 ? p.colorOps.join(', ') : 'Default'}
                  </td>
                  <td className="px-4 py-2">{p.annotations}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Fonts List */}
      {(mode === 'fonts' || mode === 'structure') && (
        <div className="glass-recessed rounded-md p-4 space-y-2.5">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Fonts Used ({report.fonts.length})
          </div>
          {report.fonts.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No embedded/vector font calls detected.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {report.fonts.map((f) => (
                <span
                  key={f.name}
                  className="rounded border border-[var(--border-plate)] bg-[var(--surface-plate)] px-2.5 py-1 font-mono text-xs"
                >
                  {f.name} <span className="text-[var(--text-muted)]">· p.{f.page}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Attachments */}
      {(mode === 'attachments' || mode === 'structure') && (
        <div className="glass-recessed rounded-md p-4 space-y-2.5">
          <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Embedded Attachments ({report.attachments.length})
          </div>
          {report.attachments.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No embedded file attachments in this PDF.</p>
          ) : (
            <div className="divide-y divide-[var(--hairline)]">
              {report.attachments.map((att) => (
                <div key={att.name} className="flex items-center justify-between py-2">
                  <span className="font-mono text-xs">{att.name}</span>
                  <button
                    type="button"
                    onClick={() =>
                      downloadBlob(
                        new Blob([new Uint8Array(att.content)]),
                        att.name
                      )
                    }
                    className="glass-pill inline-flex items-center gap-1 rounded px-2.5 py-1 text-xs font-medium"
                  >
                    <Download className="h-3 w-3" />
                    Save ({formatBytes(att.content.byteLength)})
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
