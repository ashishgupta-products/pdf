import React, { useState, useEffect } from 'react';
import { PDFDocument, StandardFonts, rgb, degrees } from 'pdf-lib';
import { Download } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- 1. RESIZE PDF (PAPER SIZE CONVERTER) ---------------- */
const PAPER_SIZES = {
  a4: { label: 'A4 (210 × 297 mm)', w: 595.28, h: 841.89 },
  letter: { label: 'US Letter (8.5 × 11 in)', w: 612, h: 792 },
  legal: { label: 'US Legal (8.5 × 14 in)', w: 612, h: 1008 },
  a3: { label: 'A3 (297 × 420 mm)', w: 841.89, h: 1190.55 },
  a5: { label: 'A5 (148 × 210 mm)', w: 419.53, h: 595.28 },
  tabloid: { label: 'Tabloid (11 × 17 in)', w: 792, h: 1224 },
} as const;

export const PdfResizeTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [paper, setPaper] = useState<keyof typeof PAPER_SIZES>('a4');
  const [keepOrientation, setKeepOrientation] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const src = await PDFDocument.load(bytes);
    const out = await PDFDocument.create();
    const spec = PAPER_SIZES[paper];

    for (let i = 0; i < src.getPageCount(); i++) {
      const srcPage = src.getPage(i);
      const { width: sw, height: sh } = srcPage.getSize();
      const isLand = keepOrientation && sw > sh;
      const tw = isLand ? spec.h : spec.w;
      const th = isLand ? spec.w : spec.h;

      const embedded = await out.embedPage(srcPage);
      const scale = Math.min(tw / sw, th / sh);
      const dw = sw * scale;
      const dh = sh * scale;
      const page = out.addPage([tw, th]);
      page.drawPage(embedded, {
        x: (tw - dw) / 2,
        y: (th - dh) / 2,
        width: dw,
        height: dh,
      });
    }

    const outBytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
      `${paper}-${file.name}`
    );
    setStatus(`Resized ${src.getPageCount()} pages to ${spec.label}.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to standardize page sizes (A4, Letter, Legal, A3, A5)"
        hint="Scales content proportionally with centered placement"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select
          value={paper}
          onChange={(e) => setPaper(e.target.value as keyof typeof PAPER_SIZES)}
          className="glass-pill rounded-md px-3 py-2 text-xs bg-transparent"
        >
          {Object.entries(PAPER_SIZES).map(([k, v]) => (
            <option key={k} value={k} className="bg-[var(--surface-plate)]">
              {v.label}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={keepOrientation}
            onChange={(e) => setKeepOrientation(e.target.checked)}
          />
          Preserve portrait / landscape per page
        </label>
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Resize & Download PDF
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 2. N-UP & BOOKLET IMPOSITION ---------------- */
export const PdfImpositionTool: React.FC<{
  mode: 'nup' | 'booklet';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [perSheet, setPerSheet] = useState<2 | 4 | 6 | 9 | 16>(2);
  const [drawBorders, setDrawBorders] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const src = await PDFDocument.load(bytes);
    const out = await PDFDocument.create();
    const n = src.getPageCount();

    if (mode === 'booklet') {
      // Pad to multiple of 4
      const padded = Math.ceil(n / 4) * 4;
      const sheetW = 841.89; // A4 landscape
      const sheetH = 595.28;
      const halfW = sheetW / 2;

      const drawSlot = async (
        targetPage: ReturnType<PDFDocument['addPage']>,
        pageIdx: number,
        slotX: number
      ) => {
        if (pageIdx < 0 || pageIdx >= n) return;
        const srcPage = src.getPage(pageIdx);
        const { width: sw, height: sh } = srcPage.getSize();
        const emb = await out.embedPage(srcPage);
        const pad = 16;
        const scale = Math.min((halfW - pad * 2) / sw, (sheetH - pad * 2) / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        targetPage.drawPage(emb, {
          x: slotX + (halfW - dw) / 2,
          y: (sheetH - dh) / 2,
          width: dw,
          height: dh,
        });
      };

      for (let i = 0; i < padded / 2; i++) {
        const leftIdx = i % 2 === 0 ? padded - 1 - i : i;
        const rightIdx = i % 2 === 0 ? i : padded - 1 - i;
        const sheet = out.addPage([sheetW, sheetH]);
        await drawSlot(sheet, leftIdx, 0);
        await drawSlot(sheet, rightIdx, halfW);
      }

      const outBytes = await out.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
        `booklet-${file.name}`
      );
      setStatus(`Imposed ${n} pages into ${padded / 2} booklet sheets (A4 Landscape).`);
      return;
    }

    // N-Up Grid (2, 4, 6, 9, or 16 per A4 sheet)
    const cols =
      perSheet === 2 ? 2 : perSheet === 4 ? 2 : perSheet === 6 ? 3 : perSheet === 9 ? 3 : 4;
    const rows =
      perSheet === 2 ? 1 : perSheet === 4 ? 2 : perSheet === 6 ? 2 : perSheet === 9 ? 3 : 4;
    const sheetW = perSheet === 2 || perSheet === 6 ? 841.89 : 595.28;
    const sheetH = perSheet === 2 || perSheet === 6 ? 595.28 : 841.89;
    const cellW = sheetW / cols;
    const cellH = sheetH / rows;

    for (let start = 0; start < n; start += perSheet) {
      const sheet = out.addPage([sheetW, sheetH]);
      for (let k = 0; k < perSheet && start + k < n; k++) {
        const col = k % cols;
        const row = Math.floor(k / cols);
        const srcPage = src.getPage(start + k);
        const { width: sw, height: sh } = srcPage.getSize();
        const emb = await out.embedPage(srcPage);
        const pad = 14;
        const scale = Math.min((cellW - pad * 2) / sw, (cellH - pad * 2) / sh);
        const dw = sw * scale;
        const dh = sh * scale;
        const cellX = col * cellW;
        const cellY = sheetH - (row + 1) * cellH;
        sheet.drawPage(emb, {
          x: cellX + (cellW - dw) / 2,
          y: cellY + (cellH - dh) / 2,
          width: dw,
          height: dh,
        });
        if (drawBorders) {
          sheet.drawRectangle({
            x: cellX + pad / 2,
            y: cellY + pad / 2,
            width: cellW - pad,
            height: cellH - pad,
            borderColor: rgb(0.75, 0.75, 0.75),
            borderWidth: 0.75,
          });
        }
      }
    }

    const outBytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
      `${perSheet}up-${file.name}`
    );
    setStatus(`Packed ${n} pages into ${out.getPageCount()} sheets (${perSheet}-up).`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          mode === 'booklet'
            ? 'Drop a PDF to arrange into saddle-stitch booklet sheets'
            : 'Drop a PDF to place multiple pages per sheet (2-up, 4-up, 6-up)'
        }
        hint="Vector page imposition via pdf-lib · Runs locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      {mode === 'nup' && (
        <div className="flex flex-wrap items-center gap-3">
          {([2, 4, 6, 9, 16] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setPerSheet(n)}
              className={`rounded-md px-3.5 py-2 font-mono text-xs font-semibold ${
                perSheet === n ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              {n}-UP
            </button>
          ))}
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={drawBorders}
              onChange={(e) => setDrawBorders(e.target.checked)}
            />
            Draw cell borders
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          {mode === 'booklet' ? 'Build Booklet PDF' : `Build ${perSheet}-Up PDF`}
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 3. SPLIT PAGES IN HALF (UN-SPREAD) ---------------- */
export const PdfSplitHalfTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [axis, setAxis] = useState<'vertical' | 'horizontal'>('vertical');
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const src = await PDFDocument.load(bytes);
    const out = await PDFDocument.create();

    for (let i = 0; i < src.getPageCount(); i++) {
      const [firstHalf] = await out.copyPages(src, [i]);
      const [secondHalf] = await out.copyPages(src, [i]);
      const { width, height } = firstHalf.getSize();

      if (axis === 'vertical') {
        firstHalf.setCropBox(0, 0, width / 2, height);
        secondHalf.setCropBox(width / 2, 0, width / 2, height);
      } else {
        firstHalf.setCropBox(0, height / 2, width, height / 2);
        secondHalf.setCropBox(0, 0, width, height / 2);
      }
      out.addPage(firstHalf);
      out.addPage(secondHalf);
    }

    const outBytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
      `halved-${file.name}`
    );
    setStatus(`Split ${src.getPageCount()} pages into ${out.getPageCount()} half-pages.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a 2-page spread PDF to split every page in half"
        hint="Turns scanned double-page spreads into single sequential pages"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex gap-2">
        {(
          [
            { id: 'vertical', label: 'Split Left / Right' },
            { id: 'horizontal', label: 'Split Top / Bottom' },
          ] as const
        ).map((opt) => (
          <button
            key={opt.id}
            type="button"
            onClick={() => setAxis(opt.id)}
            className={`rounded-md px-3.5 py-2 text-xs font-medium ${
              axis === opt.id ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Split Pages & Download
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 4. INSERT BLANK PAGES / ALTERNATE MIX / MARGINS / ORIENTATION ---------------- */
export const PdfBlankPagesTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [mode, setMode] = useState<'every' | 'after'>('every');
  const [afterPage, setAfterPage] = useState(1);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    const total = doc.getPageCount();
    const out = await PDFDocument.create();

    for (let i = 0; i < total; i++) {
      const [page] = await out.copyPages(doc, [i]);
      const { width, height } = page.getSize();
      out.addPage(page);
      if (mode === 'every' || (mode === 'after' && i + 1 === afterPage)) {
        out.addPage([width, height]);
      }
    }
    const outBytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
      `blank-added-${file.name}`
    );
    setStatus(`Exported ${out.getPageCount()} pages.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label="Drop a PDF to insert blank pages"
        hint="Insert a matching-size blank page after every page or at a specific page"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setMode('every')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${
            mode === 'every' ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
          }`}
        >
          After Every Page
        </button>
        <button
          type="button"
          onClick={() => setMode('after')}
          className={`rounded-md px-3 py-1.5 text-xs font-medium ${
            mode === 'after' ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
          }`}
        >
          After Specific Page
        </button>
        {mode === 'after' && (
          <input
            type="number"
            min={1}
            value={afterPage}
            onChange={(e) => setAfterPage(Math.max(1, Number(e.target.value)))}
            className="glass-pill w-24 rounded-md px-3 py-1.5 text-xs bg-transparent"
          />
        )}
      </div>
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Insert & Download
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

export const PdfAlternateMixTool: React.FC<{ onRecordFile: (file: File) => void }> = ({
  onRecordFile,
}) => {
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [reverseB, setReverseB] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const run = async () => {
    if (!fileA || !fileB) return;
    const docA = await PDFDocument.load(await fileA.arrayBuffer());
    const docB = await PDFDocument.load(await fileB.arrayBuffer());
    const out = await PDFDocument.create();
    const countA = docA.getPageCount();
    const countB = docB.getPageCount();
    const max = Math.max(countA, countB);

    for (let i = 0; i < max; i++) {
      if (i < countA) {
        const [p] = await out.copyPages(docA, [i]);
        out.addPage(p);
      }
      const bIdx = reverseB ? countB - 1 - i : i;
      if (bIdx >= 0 && bIdx < countB) {
        const [p] = await out.copyPages(docB, [bIdx]);
        out.addPage(p);
      }
    }

    const bytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
      'interleaved-jellykit.pdf'
    );
    setStatus(`Interleaved ${countA} + ${countB} pages (${out.getPageCount()} total).`);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <ToolFileDrop
          accept="application/pdf,.pdf"
          label={fileA ? `PDF A: ${fileA.name}` : 'Select PDF A (Odd pages)'}
          hint="First stack of scanned pages"
          onFiles={(fs) => {
            onRecordFile(fs[0]);
            setFileA(fs[0]);
          }}
        />
        <ToolFileDrop
          accept="application/pdf,.pdf"
          label={fileB ? `PDF B: ${fileB.name}` : 'Select PDF B (Even pages)'}
          hint="Second stack of scanned pages"
          onFiles={(fs) => {
            onRecordFile(fs[0]);
            setFileB(fs[0]);
          }}
        />
      </div>

      <div className="glass-recessed rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={reverseB}
            onChange={(e) => setReverseB(e.target.checked)}
          />
          Reverse PDF B order (for simplex double-sided scans)
        </label>
        <button
          type="button"
          disabled={!fileA || !fileB}
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-40"
        >
          <Download className="h-3.5 w-3.5" />
          Mix & Download PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 5. BATES NUMBERING & STATUS STAMP & GUTTER MARGINS & ORIENTATION ---------------- */
export const PdfBatesStampTool: React.FC<{
  mode: 'bates' | 'badge';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [prefix, setPrefix] = useState('DOC-');
  const [startNum, setStartNum] = useState(1);
  const [digits, setDigits] = useState(5);
  const [badgeText, setBadgeText] = useState('APPROVED');
  const [includeDate, setIncludeDate] = useState(true);
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const doc = await PDFDocument.load(bytes);
    const font = await doc.embedFont(StandardFonts.CourierBold);

    doc.getPages().forEach((page, i) => {
      const { width, height } = page.getSize();
      if (mode === 'bates') {
        const label = `${prefix}${String(startNum + i).padStart(digits, '0')}`;
        const tw = font.widthOfTextAtSize(label, 10);
        page.drawText(label, {
          x: width - tw - 28,
          y: 20,
          size: 10,
          font,
          color: rgb(0.15, 0.15, 0.15),
        });
      } else {
        const dateStr = includeDate ? ` · ${new Date().toISOString().slice(0, 10)}` : '';
        const label = `${badgeText.toUpperCase()}${dateStr}`;
        const tw = font.widthOfTextAtSize(label, 12);
        const boxW = tw + 20;
        const boxH = 26;
        const bx = width - boxW - 28;
        const by = height - boxH - 28;
        page.drawRectangle({
          x: bx,
          y: by,
          width: boxW,
          height: boxH,
          borderColor: rgb(0.92, 0.32, 0.1),
          borderWidth: 1.5,
        });
        page.drawText(label, {
          x: bx + 10,
          y: by + 8,
          size: 12,
          font,
          color: rgb(0.92, 0.32, 0.1),
        });
      }
    });

    const out = await doc.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
      `${mode}-${file.name}`
    );
    setStatus(`Stamped ${doc.getPageCount()} pages.`);
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          mode === 'bates'
            ? 'Drop a PDF to apply sequential Bates numbering'
            : 'Drop a PDF to stamp an APPROVED / DRAFT / DATE badge'
        }
        hint="Vector Courier stamp via pdf-lib · Runs locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      {mode === 'bates' ? (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Prefix</span>
            <input
              type="text"
              value={prefix}
              onChange={(e) => setPrefix(e.target.value)}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Start #</span>
            <input
              type="number"
              min={0}
              value={startNum}
              onChange={(e) => setStartNum(Math.max(0, Number(e.target.value)))}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Zero Pad</span>
            <input
              type="number"
              min={2}
              max={10}
              value={digits}
              onChange={(e) => setDigits(Math.min(10, Math.max(2, Number(e.target.value))))}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={badgeText}
            onChange={(e) => setBadgeText(e.target.value)}
            className="glass-pill rounded px-3 py-2 text-xs bg-transparent"
          />
          {['APPROVED', 'DRAFT', 'CONFIDENTIAL', 'FINAL'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => setBadgeText(preset)}
              className="glass-pill rounded px-2.5 py-1.5 font-mono text-[10px]"
            >
              {preset}
            </button>
          ))}
          <label className="inline-flex items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={includeDate}
              onChange={(e) => setIncludeDate(e.target.checked)}
            />
            Append date
          </label>
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Apply & Download PDF
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

export const PdfMarginsOrientationTool: React.FC<{
  mode: 'margins' | 'orientation';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [pad, setPad] = useState({ top: 18, right: 18, bottom: 18, left: 48 });
  const [targetOri, setTargetOri] = useState<'portrait' | 'landscape'>('portrait');
  const [status, setStatus] = useState<string | null>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const run = async () => {
    if (!bytes || !file) return;
    const src = await PDFDocument.load(bytes);

    if (mode === 'orientation') {
      src.getPages().forEach((page) => {
        const { width, height } = page.getSize();
        const isLand = width > height;
        if ((targetOri === 'portrait' && isLand) || (targetOri === 'landscape' && !isLand)) {
          page.setRotation(degrees((page.getRotation().angle + 90) % 360));
        }
      });
      const out = await src.save({ useObjectStreams: true });
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        `${targetOri}-${file.name}`
      );
      setStatus(`Normalized all pages to ${targetOri}.`);
      return;
    }

    const out = await PDFDocument.create();
    for (let i = 0; i < src.getPageCount(); i++) {
      const sp = src.getPage(i);
      const { width, height } = sp.getSize();
      const emb = await out.embedPage(sp);
      const np = out.addPage([width + pad.left + pad.right, height + pad.top + pad.bottom]);
      np.drawPage(emb, { x: pad.left, y: pad.bottom, width, height });
    }
    const outBytes = await out.save({ useObjectStreams: true });
    downloadBlob(
      new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
      `padded-${file.name}`
    );
    setStatus('Added binding margins to all pages.');
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          mode === 'margins'
            ? 'Drop a PDF to expand page margins or add a binding gutter'
            : 'Drop a PDF to fix mixed portrait / landscape page orientations'
        }
        hint="Runs locally via pdf-lib · Zero uploads"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      {mode === 'margins' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {(['top', 'right', 'bottom', 'left'] as const).map((side) => (
            <label key={side} className="space-y-1">
              <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                {side} pad (pt)
              </span>
              <input
                type="number"
                min={0}
                max={300}
                value={pad[side]}
                onChange={(e) =>
                  setPad((p) => ({ ...p, [side]: Math.max(0, Number(e.target.value)) }))
                }
                className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
              />
            </label>
          ))}
        </div>
      ) : (
        <div className="flex gap-2">
          {(['portrait', 'landscape'] as const).map((o) => (
            <button
              key={o}
              type="button"
              onClick={() => setTargetOri(o)}
              className={`rounded-md px-3.5 py-2 text-xs font-medium capitalize ${
                targetOri === o ? 'hw-primary' : 'glass-pill text-[var(--text-secondary)]'
              }`}
            >
              Force {o}
            </button>
          ))}
        </div>
      )}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => void run()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Apply & Download PDF
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};
