import React, { useState, useEffect, useRef } from 'react';
import JSZip from 'jszip';
import { Download, Camera, Copy, Check } from 'lucide-react';
import { ToolFileDrop, canvasToBlob, downloadBlob, loadImageFromFile } from './toolUtils';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- 1. SCREENSHOT STUDIO & MOCKUPS ---------------- */
export type FrameStyle =
  | 'none'
  | 'macos'
  | 'browser'
  | 'windows'
  | 'phone'
  | 'laptop';

export const ScreenshotMockupTool: React.FC<{
  defaultFrame?: FrameStyle;
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ defaultFrame = 'macos', initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [frame, setFrame] = useState<FrameStyle>(defaultFrame);
  const [padding, setPadding] = useState(56);
  const [bgA, setBgA] = useState('#E4E2DC');
  const [bgB, setBgB] = useState('#C6C3BA');
  const [urlText, setUrlText] = useState('jellykit.site');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    setFrame(defaultFrame);
  }, [defaultFrame]);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setImgEl(await loadImageFromFile(f));
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const c = canvasRef.current;
    const iw = Math.min(1400, imgEl.naturalWidth);
    const ih = Math.round((imgEl.naturalHeight * iw) / imgEl.naturalWidth);
    const chromeH =
      frame === 'macos' || frame === 'windows' ? 38 : frame === 'browser' ? 48 : 0;
    const bezel = frame === 'phone' ? 18 : frame === 'laptop' ? 20 : 0;
    const laptopBase = frame === 'laptop' ? 26 : 0;

    c.width = iw + (padding + bezel) * 2;
    c.height = ih + chromeH + (padding + bezel) * 2 + laptopBase;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, bgA);
    grad.addColorStop(1, bgB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    const winX = padding;
    const winY = padding;
    const winW = iw + bezel * 2;
    const winH = ih + chromeH + bezel * 2;
    const rad = frame === 'phone' ? 34 : frame === 'windows' ? 8 : 14;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.22)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    ctx.fillStyle = frame === 'phone' || frame === 'laptop' ? '#181817' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, rad);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, rad);
    ctx.clip();

    if (frame === 'macos' || frame === 'browser') {
      ctx.fillStyle = '#f3f2ee';
      ctx.fillRect(winX, winY, winW, chromeH);
      ['#ff5f56', '#ffbd2e', '#27c93f'].forEach((col, i) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(winX + 20 + i * 18, winY + chromeH / 2, 5.5, 0, Math.PI * 2);
        ctx.fill();
      });
      if (frame === 'browser') {
        ctx.fillStyle = '#e4e2dc';
        ctx.beginPath();
        ctx.roundRect(winX + 86, winY + 10, Math.max(120, winW - 120), 28, 6);
        ctx.fill();
        ctx.fillStyle = '#52504b';
        ctx.font = '12px monospace';
        ctx.fillText(urlText, winX + 98, winY + 28);
      }
    } else if (frame === 'windows') {
      ctx.fillStyle = '#ecebe6';
      ctx.fillRect(winX, winY, winW, chromeH);
      ctx.fillStyle = '#181817';
      ctx.font = '12px sans-serif';
      ctx.fillText(urlText, winX + 14, winY + 23);
      ctx.fillText('—   □   ✕', winX + winW - 76, winY + 23);
    }

    ctx.drawImage(imgEl, winX + bezel, winY + bezel + chromeH, iw, ih);
    ctx.restore();

    if (frame === 'phone') {
      ctx.fillStyle = '#111110';
      ctx.beginPath();
      ctx.roundRect(winX + winW / 2 - 44, winY + 10, 88, 16, 8);
      ctx.fill();
    } else if (frame === 'laptop') {
      ctx.fillStyle = '#9a9891';
      ctx.beginPath();
      ctx.roundRect(winX - 28, winY + winH, winW + 56, 14, 6);
      ctx.fill();
    }
  }, [imgEl, frame, padding, bgA, bgB, urlText]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop a screenshot to frame in a macOS, Browser, Windows, Phone, or Laptop mockup"
        hint="Renders crisp studio shadows & gradient backdrops locally"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <div className="lg:col-span-8 glass-recessed rounded-lg p-4 flex items-center justify-center">
        <canvas ref={canvasRef} className="max-h-[480px] max-w-full rounded object-contain" />
      </div>

      <div className="lg:col-span-4 glass-recessed rounded-lg p-4 space-y-3.5">
        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">Frame Style</span>
          <select
            value={frame}
            onChange={(e) => setFrame(e.target.value as FrameStyle)}
            className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
          >
            <option value="macos" className="bg-[var(--surface-plate)]">macOS Window</option>
            <option value="browser" className="bg-[var(--surface-plate)]">Browser Window</option>
            <option value="windows" className="bg-[var(--surface-plate)]">Windows Frame</option>
            <option value="phone" className="bg-[var(--surface-plate)]">Phone Mockup</option>
            <option value="laptop" className="bg-[var(--surface-plate)]">Laptop Mockup</option>
            <option value="none" className="bg-[var(--surface-plate)]">Border &amp; Shadow Only</option>
          </select>
        </label>

        {(frame === 'browser' || frame === 'windows') && (
          <input
            type="text"
            value={urlText}
            onChange={(e) => setUrlText(e.target.value)}
            placeholder="Window title / URL"
            className="glass-pill w-full rounded px-3 py-1.5 text-xs bg-transparent"
          />
        )}

        <label className="block space-y-1">
          <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
            Padding ({padding}px)
          </span>
          <input
            type="range"
            min={0}
            max={120}
            value={padding}
            onChange={(e) => setPadding(Number(e.target.value))}
            className="w-full"
          />
        </label>

        <div className="flex items-center gap-3 text-xs">
          <label className="flex items-center gap-1.5">
            <span>Bg 1</span>
            <input type="color" value={bgA} onChange={(e) => setBgA(e.target.value)} />
          </label>
          <label className="flex items-center gap-1.5">
            <span>Bg 2</span>
            <input type="color" value={bgB} onChange={(e) => setBgB(e.target.value)} />
          </label>
        </div>

        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `mockup-${file.name.replace(/\.[^.]+$/, '')}.png`);
          }}
          className="hw-primary w-full inline-flex items-center justify-center gap-1.5 rounded-md py-2.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export Mockup PNG
        </button>
      </div>
    </div>
  );
};

/* ---------------- 2. WATERMARK / MEME / CAPTION / ADD TEXT ---------------- */
export const ImageTextOverlayTool: React.FC<{
  mode: 'watermark' | 'meme' | 'caption' | 'text';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [topText, setTopText] = useState(
    mode === 'watermark' ? 'JELLYKIT' : mode === 'meme' ? 'WHEN ALL TOOLS RUN LOCALLY' : 'Clean caption here'
  );
  const [bottomText, setBottomText] = useState(mode === 'meme' ? 'ZERO UPLOADS' : '');
  const [fontSize, setFontSize] = useState(36);
  const [color, setColor] = useState('#ffffff');
  const [opacity, setOpacity] = useState(0.35);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setImgEl(await loadImageFromFile(f));
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!imgEl || !canvasRef.current) return;
    const c = canvasRef.current;
    const capH = mode === 'caption' ? 68 : 0;
    c.width = imgEl.naturalWidth;
    c.height = imgEl.naturalHeight + capH;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (mode === 'caption') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(imgEl, 0, capH);
      ctx.fillStyle = '#181817';
      ctx.font = `600 ${Math.max(18, Math.round(c.width / 28))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(topText, c.width / 2, capH / 2);
      return;
    }

    ctx.drawImage(imgEl, 0, 0);

    if (mode === 'watermark') {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.fillStyle = color;
      ctx.font = `700 ${fontSize}px sans-serif`;
      ctx.translate(c.width / 2, c.height / 2);
      ctx.rotate(-0.52);
      for (let y = -c.height; y < c.height; y += fontSize * 3.5) {
        for (let x = -c.width; x < c.width; x += Math.max(160, topText.length * fontSize * 0.9)) {
          ctx.fillText(topText, x, y);
        }
      }
      ctx.restore();
      return;
    }

    const sz = Math.max(20, Math.round((c.width / 640) * fontSize));
    ctx.font = `900 ${sz}px Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = Math.max(3, Math.round(sz / 10));
    ctx.strokeStyle = '#000000';
    ctx.fillStyle = color;

    if (topText.trim()) {
      const txt = mode === 'meme' ? topText.toUpperCase() : topText;
      const yPos = mode === 'meme' ? sz + 16 : c.height / 2;
      ctx.strokeText(txt, c.width / 2, yPos);
      ctx.fillText(txt, c.width / 2, yPos);
    }
    if (bottomText.trim()) {
      const txt = mode === 'meme' ? bottomText.toUpperCase() : bottomText;
      ctx.strokeText(txt, c.width / 2, c.height - 24);
      ctx.fillText(txt, c.width / 2, c.height - 24);
    }
  }, [imgEl, mode, topText, bottomText, fontSize, color, opacity]);

  if (!file || !imgEl) {
    return (
      <ToolFileDrop
        accept="image/*"
        label="Drop an image to add watermark, meme text, or caption"
        hint="Renders crisp typography directly on Canvas"
        onFiles={(fs) => void load(fs[0])}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center gap-3">
        <input
          type="text"
          value={topText}
          onChange={(e) => setTopText(e.target.value)}
          placeholder="Text"
          className="glass-pill flex-1 min-w-[160px] rounded px-3 py-1.5 text-xs bg-transparent"
        />
        {mode === 'meme' && (
          <input
            type="text"
            value={bottomText}
            onChange={(e) => setBottomText(e.target.value)}
            placeholder="Bottom text"
            className="glass-pill flex-1 min-w-[160px] rounded px-3 py-1.5 text-xs bg-transparent"
          />
        )}
        <input type="color" value={color} onChange={(e) => setColor(e.target.value)} />
        {mode === 'watermark' && (
          <input
            type="range"
            min={0.1}
            max={0.9}
            step={0.05}
            value={opacity}
            onChange={(e) => setOpacity(Number(e.target.value))}
            className="w-24"
          />
        )}
        <input
          type="range"
          min={16}
          max={80}
          value={fontSize}
          onChange={(e) => setFontSize(Number(e.target.value))}
          className="w-24"
        />
        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            const blob = await canvasToBlob(canvasRef.current, 'image/png');
            downloadBlob(blob, `${mode}-${file.name.replace(/\.[^.]+$/, '')}.png`);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Export PNG
        </button>
      </div>
      <div className="glass-recessed rounded-lg p-4 flex justify-center">
        <canvas ref={canvasRef} className="max-h-[460px] max-w-full rounded" />
      </div>
    </div>
  );
};

/* ---------------- 3. FAVICON, LETTER FAVICON, IMAGE TO ICO & APP ICON PACK ---------------- */
async function buildIcoFromCanvas(srcCanvas: HTMLCanvasElement, sizes = [16, 32, 48]): Promise<Blob> {
  const pngBuffers: { size: number; bytes: Uint8Array }[] = [];
  for (const sz of sizes) {
    const c = document.createElement('canvas');
    c.width = sz;
    c.height = sz;
    c.getContext('2d')?.drawImage(srcCanvas, 0, 0, sz, sz);
    const blob = await canvasToBlob(c, 'image/png');
    pngBuffers.push({ size: sz, bytes: new Uint8Array(await blob.arrayBuffer()) });
  }

  const headerSize = 6 + pngBuffers.length * 16;
  const totalSize = headerSize + pngBuffers.reduce((s, p) => s + p.bytes.byteLength, 0);
  const out = new Uint8Array(totalSize);
  const view = new DataView(out.buffer);

  // ICONDIR
  view.setUint16(0, 0, true);
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, pngBuffers.length, true);

  let dataOffset = headerSize;
  pngBuffers.forEach((entry, idx) => {
    const dirOff = 6 + idx * 16;
    out[dirOff] = entry.size >= 256 ? 0 : entry.size;
    out[dirOff + 1] = entry.size >= 256 ? 0 : entry.size;
    out[dirOff + 2] = 0;
    out[dirOff + 3] = 0;
    view.setUint16(dirOff + 4, 1, true);
    view.setUint16(dirOff + 6, 32, true);
    view.setUint32(dirOff + 8, entry.bytes.byteLength, true);
    view.setUint32(dirOff + 12, dataOffset, true);
    out.set(entry.bytes, dataOffset);
    dataOffset += entry.bytes.byteLength;
  });

  return new Blob([out], { type: 'image/x-icon' });
}

export const FaviconAppIconTool: React.FC<{
  mode: 'favicon' | 'text-favicon' | 'ico' | 'app-icons';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [imgEl, setImgEl] = useState<HTMLImageElement | null>(null);
  const [glyph, setGlyph] = useState('J');
  const [bg, setBg] = useState('#181817');
  const [fg, setFg] = useState('#EB5219');
  const [rounded, setRounded] = useState(true);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const load = async (f: File) => {
    onRecordFile(f);
    setImgEl(await loadImageFromFile(f));
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.type.startsWith('image/')) {
      void load(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, 512, 512);

    if (imgEl && mode !== 'text-favicon') {
      ctx.drawImage(imgEl, 0, 0, 512, 512);
    } else {
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.roundRect(0, 0, 512, 512, rounded ? 112 : 0);
      ctx.fill();
      ctx.fillStyle = fg;
      ctx.font = '700 280px Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(glyph || 'J', 256, 266);
    }
  }, [imgEl, glyph, bg, fg, rounded, mode]);

  const exportIco = async () => {
    if (!canvasRef.current) return;
    const ico = await buildIcoFromCanvas(canvasRef.current, [16, 32, 48]);
    downloadBlob(ico, 'favicon.ico');
  };

  const exportPackZip = async () => {
    if (!canvasRef.current) return;
    const zip = new JSZip();
    const sizes = mode === 'app-icons' ? [48, 72, 96, 120, 144, 152, 180, 192, 512] : [16, 32, 48, 180, 192, 512];
    for (const sz of sizes) {
      const c = document.createElement('canvas');
      c.width = sz;
      c.height = sz;
      c.getContext('2d')?.drawImage(canvasRef.current, 0, 0, sz, sz);
      zip.file(`icon-${sz}x${sz}.png`, await canvasToBlob(c, 'image/png'));
    }
    zip.file('favicon.ico', await buildIcoFromCanvas(canvasRef.current));
    const blob = await zip.generateAsync({ type: 'blob' });
    downloadBlob(blob, mode === 'app-icons' ? 'app-icons-ios-android.zip' : 'favicons-pack.zip');
  };

  return (
    <div className="space-y-4">
      {mode !== 'text-favicon' && (
        <ToolFileDrop
          accept="image/*,.svg"
          label="Drop a logo or SVG (or use the letter generator below)"
          hint="Generates multi-size .ico and iOS/Android/PWA PNG packs locally"
          onFiles={(fs) => void load(fs[0])}
        />
      )}

      <div className="glass-recessed rounded-md p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-4 flex justify-center">
          <canvas ref={canvasRef} className="h-40 w-40 rounded-lg border border-[var(--border-plate)]" />
        </div>

        <div className="md:col-span-8 space-y-3">
          {(!imgEl || mode === 'text-favicon') && (
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                maxLength={3}
                value={glyph}
                onChange={(e) => setGlyph(e.target.value)}
                className="glass-pill w-20 rounded px-3 py-2 text-center font-bold bg-transparent"
              />
              <label className="inline-flex items-center gap-1.5 text-xs">
                <span>Bg</span>
                <input type="color" value={bg} onChange={(e) => setBg(e.target.value)} />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <span>Text</span>
                <input type="color" value={fg} onChange={(e) => setFg(e.target.value)} />
              </label>
              <label className="inline-flex items-center gap-1.5 text-xs">
                <input
                  type="checkbox"
                  checked={rounded}
                  onChange={(e) => setRounded(e.target.checked)}
                />
                Rounded
              </label>
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => void exportIco()}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Download favicon.ico
            </button>
            <button
              type="button"
              onClick={() => void exportPackZip()}
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium"
            >
              <Download className="h-3.5 w-3.5" />
              Download Full Icon Pack (.zip)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 4. GIF MAKER (PURE-JS GIF89a) & GIF FRAME EXTRACTOR ---------------- */
export function encodeGif89a(frames: ImageData[], delayCs: number): Blob {
  const width = frames[0].width;
  const height = frames[0].height;
  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const push16 = (v: number) => {
    bytes.push(v & 0xff, (v >> 8) & 0xff);
  };

  // Header + Logical Screen Descriptor (6x6x6 = 216 palette padded to 256)
  pushStr('GIF89a');
  push16(width);
  push16(height);
  bytes.push(0xf7, 0, 0); // Global color table, 8-bit (256 entries)

  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        bytes.push(r * 51, g * 51, b * 51);
      }
    }
  }
  for (let i = 216; i < 256; i++) bytes.push(0, 0, 0);

  // Netscape looping application extension
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01, 0x00, 0x00, 0x00);

  for (const frame of frames) {
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    push16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    push16(0);
    push16(0);
    push16(width);
    push16(height);
    bytes.push(0x00);

    // Uncompressed-style LZW stream (clear code every 124 pixels so no dictionary overflow!)
    const minCodeSize = 8;
    bytes.push(minCodeSize);
    const clearCode = 256;
    const eoiCode = 257;

    let bitBuf = 0;
    let bitCount = 0;
    const subBlock: number[] = [];
    const flushSub = () => {
      if (subBlock.length > 0) {
        bytes.push(subBlock.length, ...subBlock);
        subBlock.length = 0;
      }
    };
    const writeCode = (code: number) => {
      bitBuf |= code << bitCount;
      bitCount += 9;
      while (bitCount >= 8) {
        subBlock.push(bitBuf & 0xff);
        if (subBlock.length === 255) flushSub();
        bitBuf >>= 8;
        bitCount -= 8;
      }
    };

    writeCode(clearCode);
    const d = frame.data;
    let count = 0;
    for (let i = 0; i < d.length; i += 4) {
      const ri = Math.round(d[i] / 51);
      const gi = Math.round(d[i + 1] / 51);
      const bi = Math.round(d[i + 2] / 51);
      writeCode(ri * 36 + gi * 6 + bi);
      count++;
      if (count % 120 === 0) writeCode(clearCode);
    }
    writeCode(eoiCode);
    if (bitCount > 0) subBlock.push(bitBuf & 0xff);
    flushSub();
    bytes.push(0x00);
  }

  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

export const GifTools: React.FC<{
  mode: 'maker' | 'frames';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [delayMs, setDelayMs] = useState(350);
  const [gifUrl, setGifUrl] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<{ url: string; blob: Blob }[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const handleFiles = async (incoming: File[]) => {
    incoming.forEach(onRecordFile);
    if (mode === 'maker') {
      setFiles((p) => [...p, ...incoming.filter((f) => f.type.startsWith('image/'))]);
    } else {
      const gif = incoming[0];
      if (!gif) return;
      setFiles([gif]);
      setStatus(null);
      if ('ImageDecoder' in window) {
        try {
          // @ts-expect-error ImageDecoder experimental DOM API
          const decoder = new ImageDecoder({ data: await gif.arrayBuffer(), type: 'image/gif' });
          await decoder.tracks.ready;
          const count = decoder.tracks.selectedTrack.frameCount;
          const out: { url: string; blob: Blob }[] = [];
          for (let i = 0; i < count; i++) {
            const res = await decoder.decode({ frameIndex: i });
            const c = document.createElement('canvas');
            c.width = res.image.displayWidth;
            c.height = res.image.displayHeight;
            c.getContext('2d')?.drawImage(res.image, 0, 0);
            res.image.close();
            const blob = await canvasToBlob(c, 'image/png');
            out.push({ url: URL.createObjectURL(blob), blob });
          }
          setExtracted(out);
          setStatus(`Extracted ${out.length} frames from ${gif.name}.`);
          return;
        } catch {
          // fallback below
        }
      }
      const img = await loadImageFromFile(gif);
      const c = document.createElement('canvas');
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext('2d')?.drawImage(img, 0, 0);
      const blob = await canvasToBlob(c, 'image/png');
      setExtracted([{ url: URL.createObjectURL(blob), blob }]);
      setStatus('Extracted primary frame (multi-frame ImageDecoder unavailable in this browser).');
    }
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) void handleFiles(initialPayload.files);
    else if (initialPayload?.file) void handleFiles([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const buildGif = async () => {
    if (files.length === 0) return;
    const imgs = await Promise.all(files.map(loadImageFromFile));
    const w = Math.min(480, imgs[0].naturalWidth);
    const h = Math.round((imgs[0].naturalHeight * w) / imgs[0].naturalWidth);
    const frames: ImageData[] = [];
    for (const im of imgs) {
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(im, 0, 0, w, h);
      frames.push(ctx.getImageData(0, 0, w, h));
    }
    const blob = encodeGif89a(frames, Math.max(2, Math.round(delayMs / 10)));
    setGifUrl(URL.createObjectURL(blob));
    downloadBlob(blob, 'animated-jellykit.gif');
    setStatus(`Built ${frames.length}-frame animated GIF.`);
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept={mode === 'frames' ? 'image/gif,.gif' : 'image/*'}
        multiple={mode === 'maker'}
        label={
          mode === 'maker'
            ? 'Drop 2+ images to build an animated GIF'
            : 'Drop an animated GIF to extract every frame as PNG'
        }
        hint="Runs locally in browser memory"
        onFiles={(fs) => void handleFiles(fs)}
      />

      {mode === 'maker' && files.length > 0 && (
        <div className="glass-recessed rounded-md p-4 space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs">{files.length} FRAMES</span>
            <label className="text-xs space-x-2">
              <span>Delay ({delayMs}ms)</span>
              <input
                type="range"
                min={80}
                max={1500}
                step={20}
                value={delayMs}
                onChange={(e) => setDelayMs(Number(e.target.value))}
              />
            </label>
            <button
              type="button"
              onClick={() => void buildGif()}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5" />
              Create Animated GIF
            </button>
          </div>
          {gifUrl && <img src={gifUrl} alt="Animated GIF preview" className="max-h-64 rounded" />}
        </div>
      )}

      {mode === 'frames' && extracted.length > 0 && (
        <div className="glass-recessed rounded-md p-4 space-y-3">
          <button
            type="button"
            onClick={async () => {
              const zip = new JSZip();
              extracted.forEach((f, i) => zip.file(`frame-${i + 1}.png`, f.blob));
              downloadBlob(await zip.generateAsync({ type: 'blob' }), 'gif-frames.zip');
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download All Frames (.zip)
          </button>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {extracted.map((f, i) => (
              <img key={i} src={f.url} alt={`Frame ${i + 1}`} className="rounded border border-[var(--border-plate)]" />
            ))}
          </div>
        </div>
      )}

      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}
    </div>
  );
};

/* ---------------- 5. SPRITE SHEET GENERATOR ---------------- */
export const SpriteSheetTool: React.FC<{ onRecordFile: (file: File) => void }> = ({
  onRecordFile,
}) => {
  const [files, setFiles] = useState<File[]>([]);
  const [cssOut, setCssOut] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const add = async (incoming: File[]) => {
    const imgs = incoming.filter((f) => f.type.startsWith('image/'));
    imgs.forEach(onRecordFile);
    const all = [...files, ...imgs];
    setFiles(all);

    const loaded = await Promise.all(all.map(loadImageFromFile));
    const cell = Math.max(64, ...loaded.map((i) => Math.max(i.naturalWidth, i.naturalHeight)));
    const cols = Math.ceil(Math.sqrt(loaded.length));
    const rows = Math.ceil(loaded.length / cols);
    const c = canvasRef.current;
    if (!c) return;
    c.width = cols * cell;
    c.height = rows * cell;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);

    const cssLines: string[] = [];
    loaded.forEach((im, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const x = col * cell;
      const y = row * cell;
      ctx.drawImage(im, x, y);
      cssLines.push(
        `.sprite-${i + 1} { width: ${im.naturalWidth}px; height: ${im.naturalHeight}px; background-position: -${x}px -${y}px; }`
      );
    });
    setCssOut(cssLines.join('\n'));
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="image/*"
        multiple
        label="Drop multiple icons/frames to pack into a PNG Sprite Sheet + CSS"
        hint="Runs locally on Canvas"
        onFiles={(fs) => void add(fs)}
      />
      <canvas
        ref={canvasRef}
        className={`max-h-72 mx-auto rounded border border-[var(--border-plate)] ${
          files.length === 0 ? 'hidden' : 'block'
        }`}
      />
      {files.length > 0 && (
        <div className="space-y-3">
          <button
            type="button"
            onClick={async () => {
              if (!canvasRef.current) return;
              downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), 'spritesheet.png');
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download Spritesheet PNG
          </button>
          <pre className="glass-recessed rounded-md p-3 font-mono text-[11px] overflow-x-auto">
            {cssOut}
          </pre>
        </div>
      )}
    </div>
  );
};

/* ---------------- 6. PLACEHOLDER, BACKGROUND, MESH, PATTERN, NOISE & CSS PATTERN GENERATORS ---------------- */
export type GenKind =
  | 'placeholder'
  | 'background'
  | 'mesh'
  | 'pattern'
  | 'noise'
  | 'css-pattern';

export const ImageGeneratorSuiteTool: React.FC<{ kind: GenKind }> = ({ kind }) => {
  const [w, setW] = useState(1200);
  const [h, setH] = useState(800);
  const [c1, setC1] = useState('#E4E2DC');
  const [c2, setC2] = useState('#EB5219');
  const [c3, setC3] = useState('#181817');
  const [patternType, setPatternType] = useState<'dots' | 'grid' | 'stripes' | 'checks'>('dots');
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    if (kind === 'placeholder') {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = c3;
      ctx.font = `700 ${Math.max(24, Math.round(w / 14))}px monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${w} × ${h}`, w / 2, h / 2);
      return;
    }

    if (kind === 'mesh' || kind === 'background') {
      ctx.fillStyle = c1;
      ctx.fillRect(0, 0, w, h);
      [
        { x: w * 0.2, y: h * 0.25, col: c2, r: w * 0.55 },
        { x: w * 0.8, y: h * 0.75, col: c3, r: w * 0.5 },
      ].forEach((orb) => {
        const g = ctx.createRadialGradient(orb.x, orb.y, 10, orb.x, orb.y, orb.r);
        g.addColorStop(0, orb.col);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      });
      ctx.globalAlpha = 1;
      return;
    }

    if (kind === 'noise') {
      const img = ctx.createImageData(w, h);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.floor(Math.random() * 255);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
      return;
    }

    ctx.fillStyle = c1;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = c2;
    ctx.strokeStyle = c2;
    const step = 28;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        if (patternType === 'dots') {
          ctx.beginPath();
          ctx.arc(x + step / 2, y + step / 2, 4, 0, Math.PI * 2);
          ctx.fill();
        } else if (patternType === 'grid') {
          ctx.strokeRect(x, y, step, step);
        } else if (patternType === 'checks' && ((x / step + y / step) % 2 === 0)) {
          ctx.fillRect(x, y, step, step);
        } else if (patternType === 'stripes' && y === 0) {
          ctx.fillRect(x, 0, 8, h);
        }
      }
    }
  }, [kind, w, h, c1, c2, c3, patternType]);

  const cssSnippet =
    patternType === 'dots'
      ? `background-color: ${c1};\nbackground-image: radial-gradient(${c2} 2px, transparent 2px);\nbackground-size: 24px 24px;`
      : patternType === 'grid'
        ? `background-color: ${c1};\nbackground-image: linear-gradient(${c2} 1px, transparent 1px), linear-gradient(90deg, ${c2} 1px, transparent 1px);\nbackground-size: 24px 24px;`
        : `background: repeating-linear-gradient(45deg, ${c1}, ${c1} 12px, ${c2} 12px, ${c2} 24px);`;

  return (
    <div className="space-y-4">
      <div className="glass-recessed rounded-md p-3 flex flex-wrap items-center gap-3">
        <input
          type="number"
          value={w}
          onChange={(e) => setW(Math.max(64, Number(e.target.value)))}
          className="glass-pill w-24 rounded px-2.5 py-1.5 text-xs bg-transparent"
        />
        <span className="text-xs">×</span>
        <input
          type="number"
          value={h}
          onChange={(e) => setH(Math.max(64, Number(e.target.value)))}
          className="glass-pill w-24 rounded px-2.5 py-1.5 text-xs bg-transparent"
        />
        <input type="color" value={c1} onChange={(e) => setC1(e.target.value)} />
        <input type="color" value={c2} onChange={(e) => setC2(e.target.value)} />
        <input type="color" value={c3} onChange={(e) => setC3(e.target.value)} />

        {(kind === 'pattern' || kind === 'css-pattern') && (
          <select
            value={patternType}
            onChange={(e) => setPatternType(e.target.value as 'dots' | 'grid' | 'stripes' | 'checks')}
            className="glass-pill rounded px-2.5 py-1.5 text-xs bg-transparent"
          >
            <option value="dots" className="bg-[var(--surface-plate)]">Dots</option>
            <option value="grid" className="bg-[var(--surface-plate)]">Grid</option>
            <option value="stripes" className="bg-[var(--surface-plate)]">Stripes</option>
            <option value="checks" className="bg-[var(--surface-plate)]">Checks</option>
          </select>
        )}

        <button
          type="button"
          onClick={async () => {
            if (!canvasRef.current) return;
            downloadBlob(await canvasToBlob(canvasRef.current, 'image/png'), `${kind}-${w}x${h}.png`);
          }}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-1.5 text-xs font-semibold"
        >
          <Download className="h-3.5 w-3.5" />
          Download PNG
        </button>
      </div>

      <div className="glass-recessed rounded-lg p-4 flex justify-center">
        <canvas ref={canvasRef} className="max-h-[380px] max-w-full rounded border border-[var(--border-plate)]" />
      </div>

      {kind === 'css-pattern' && (
        <div className="glass-recessed rounded-md p-3 space-y-2">
          <div className="flex justify-between items-center">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">CSS</span>
            <button
              type="button"
              onClick={async () => {
                await navigator.clipboard.writeText(cssSnippet);
                setCopied(true);
                setTimeout(() => setCopied(false), 1200);
              }}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)]"
            >
              {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copied ? 'Copied' : 'Copy CSS'}
            </button>
          </div>
          <pre className="font-mono text-xs">{cssSnippet}</pre>
        </div>
      )}
    </div>
  );
};

/* ---------------- 7. WEBCAM PHOTO ---------------- */
export const WebcamPhotoTool: React.FC = () => {
  const [active, setActive] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(false);
  };

  useEffect(() => () => stopCamera(), []);

  const startCamera = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      setActive(true);
      setTimeout(() => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }, 20);
    } catch {
      setError('Camera permission denied or no webcam available.');
    }
  };

  const captureNow = () => {
    if (!videoRef.current) return;
    const v = videoRef.current;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    c.getContext('2d')?.drawImage(v, 0, 0);
    setPhotoUrl(c.toDataURL('image/png'));
  };

  const startCountdown = () => {
    setCountdown(3);
    let n = 3;
    const id = setInterval(() => {
      n--;
      if (n <= 0) {
        clearInterval(id);
        setCountdown(null);
        captureNow();
      } else {
        setCountdown(n);
      }
    }, 1000);
  };

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex flex-wrap gap-2.5">
        {!active ? (
          <button
            type="button"
            onClick={() => void startCamera()}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Camera className="h-3.5 w-3.5" />
            Start Camera
          </button>
        ) : (
          <>
            <button
              type="button"
              onClick={captureNow}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <Camera className="h-3.5 w-3.5" />
              Take Photo
            </button>
            <button
              type="button"
              onClick={startCountdown}
              className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium"
            >
              3s Timer
            </button>
            <button
              type="button"
              onClick={stopCamera}
              className="glass-pill rounded-md px-3.5 py-2 text-xs text-[var(--text-secondary)]"
            >
              Stop Camera
            </button>
          </>
        )}
      </div>

      {error && <p className="text-xs text-[var(--accent)]">{error}</p>}

      {active && (
        <div className="relative flex justify-center">
          <video ref={videoRef} autoPlay playsInline className="max-h-80 rounded border border-[var(--border-plate)]" />
          {countdown !== null && (
            <div className="absolute inset-0 flex items-center justify-center text-5xl font-bold text-white drop-shadow-lg">
              {countdown}
            </div>
          )}
        </div>
      )}

      {photoUrl && (
        <div className="space-y-2">
          <img src={photoUrl} alt="Captured webcam" className="max-h-72 mx-auto rounded" />
          <a
            href={photoUrl}
            download="webcam-photo.png"
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" />
            Download PNG
          </a>
        </div>
      )}
    </div>
  );
};
