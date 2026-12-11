import React, { useState, useEffect, useRef } from 'react';
import { Download, Volume2, VolumeX, Play, Trash2 } from 'lucide-react';
import { ToolFileDrop, downloadBlob, canvasToBlob } from './toolUtils';
import { formatBytes } from '../data/catalog';
import type { DroppedPayload } from '../types/jellykit';

/* ---------------- SHARED WEB AUDIO + WAV ENCODER ---------------- */
export function encodeAudioBufferToWav(buffer: AudioBuffer, bitDepth: 16 | 24 | 32 = 16): Blob {
  const numCh = buffer.numberOfChannels;
  const sr = buffer.sampleRate;
  const len = buffer.length;
  const bytesPerSample = bitDepth / 8;
  const blockAlign = numCh * bytesPerSample;
  const dataSize = len * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);

  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, bitDepth === 32 ? 3 : 1, true); // 3 = IEEE float, 1 = PCM
  view.setUint16(22, numCh, true);
  view.setUint32(24, sr, true);
  view.setUint32(28, sr * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels = Array.from({ length: numCh }, (_, c) => buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < len; i++) {
    for (let c = 0; c < numCh; c++) {
      const s = Math.max(-1, Math.min(1, channels[c][i]));
      if (bitDepth === 16) {
        view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      } else if (bitDepth === 24) {
        const val = Math.round(s < 0 ? s * 0x800000 : s * 0x7fffff);
        view.setUint8(offset, val & 0xff);
        view.setUint8(offset + 1, (val >> 8) & 0xff);
        view.setUint8(offset + 2, (val >> 16) & 0xff);
      } else {
        view.setFloat32(offset, s, true);
      }
      offset += bytesPerSample;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export async function decodeMediaAudio(file: File): Promise<AudioBuffer> {
  const ctx = new AudioContext();
  try {
    const ab = await file.arrayBuffer();
    return await ctx.decodeAudioData(ab);
  } finally {
    void ctx.close();
  }
}

async function resampleAudioBuffer(buf: AudioBuffer, targetSr: number): Promise<AudioBuffer> {
  if (buf.sampleRate === targetSr) return buf;
  const targetLen = Math.max(1, Math.round(buf.duration * targetSr));
  const off = new OfflineAudioContext(buf.numberOfChannels, targetLen, targetSr);
  const src = off.createBufferSource();
  src.buffer = buf;
  src.connect(off.destination);
  src.start();
  return off.startRendering();
}

function drawWaveformOnCanvas(
  canvas: HTMLCanvasElement,
  buf: AudioBuffer,
  waveColor = '#eb5219',
  bgColor = '#181817',
  selStartRatio = 0,
  selEndRatio = 1
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  if (bgColor !== 'transparent') {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, w, h);
  } else {
    ctx.clearRect(0, 0, w, h);
  }

  if (selStartRatio > 0 || selEndRatio < 1) {
    ctx.fillStyle = 'rgba(235, 82, 25, 0.16)';
    ctx.fillRect(selStartRatio * w, 0, (selEndRatio - selStartRatio) * w, h);
  }

  const data = buf.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / w));
  const mid = h / 2;
  ctx.fillStyle = waveColor;
  for (let x = 0; x < w; x++) {
    let min = 1, max = -1;
    const start = x * step;
    for (let i = 0; i < step && start + i < data.length; i++) {
      const v = data[start + i];
      if (v < min) min = v;
      if (v > max) max = v;
    }
    const yTop = mid + min * mid * 0.9;
    const barH = Math.max(1, (max - min) * mid * 0.9);
    ctx.fillRect(x, yTop, 1, barH);
  }
}

function createAudioBufferFromChannels(channels: Float32Array[], sampleRate: number): AudioBuffer {
  const ctx = new OfflineAudioContext(channels.length, Math.max(1, channels[0]?.length ?? 1), sampleRate);
  const out = ctx.createBuffer(channels.length, Math.max(1, channels[0]?.length ?? 1), sampleRate);
  channels.forEach((ch, idx) => out.getChannelData(idx).set(ch));
  return out;
}

function timeStretchOverlapAdd(input: Float32Array, rate: number): Float32Array {
  const winSize = 1024;
  const hopOut = 256;
  const hopIn = Math.max(32, Math.round(hopOut * rate));
  const outLen = Math.max(winSize, Math.round(input.length / rate));
  const out = new Float32Array(outLen);
  const norm = new Float32Array(outLen);
  let inPos = 0;
  let outPos = 0;
  while (inPos + winSize < input.length && outPos + winSize < outLen) {
    for (let i = 0; i < winSize; i++) {
      const w = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (winSize - 1)));
      out[outPos + i] += input[inPos + i] * w;
      norm[outPos + i] += w;
    }
    inPos += hopIn;
    outPos += hopOut;
  }
  for (let i = 0; i < outLen; i++) {
    if (norm[i] > 1e-6) out[i] /= norm[i];
  }
  return out;
}

/* ---------------- 1. AUDIO INSPECTOR & WAVEFORM VIEWER ---------------- */
export const AudioInspectorWaveformTool: React.FC<{
  mode: 'inspector' | 'waveform';
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [waveColor, setWaveColor] = useState('#eb5219');
  const [bgColor, setBgColor] = useState('#181817');
  const [err, setErr] = useState('');

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setErr('');
    setAudioUrl(URL.createObjectURL(f));
    try {
      const decoded = await decodeMediaAudio(f);
      setBuf(decoded);
    } catch {
      setErr('Could not decode audio stream in this browser.');
      setBuf(null);
    }
  };

  useEffect(() => {
    if (initialPayload?.file) void load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!buf || !canvasRef.current) return;
    canvasRef.current.width = 960;
    canvasRef.current.height = 240;
    drawWaveformOnCanvas(canvasRef.current, buf, waveColor, bgColor);
  }, [buf, waveColor, bgColor]);

  const metrics = React.useMemo(() => {
    if (!buf) return null;
    const ch = buf.getChannelData(0);
    let peak = 0;
    let sumSq = 0;
    for (let i = 0; i < ch.length; i += 4) {
      const a = Math.abs(ch[i]);
      if (a > peak) peak = a;
      sumSq += ch[i] * ch[i];
    }
    const rms = Math.sqrt(sumSq / Math.max(1, ch.length / 4));
    const peakDb = peak > 0 ? (20 * Math.log10(peak)).toFixed(1) : '-∞';
    const rmsDb = rms > 0 ? (20 * Math.log10(rms)).toFixed(1) : '-∞';
    return { peakDb, rmsDb };
  }, [buf]);

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept="audio/*,video/*"
        label="Drop an audio (or video) file to inspect"
        hint="MP3, WAV, FLAC, OGG, M4A, AAC, WebM, MP4 — decoded locally"
        onFiles={(f) => { if (f[0]) void load(f[0]); }}
      />
      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}
      {buf && file && (
        <div className="space-y-4">
          {mode === 'waveform' && (
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <label className="flex items-center gap-2"><span>Wave</span><input type="color" value={waveColor} onChange={(e) => setWaveColor(e.target.value)} /></label>
              <label className="flex items-center gap-2"><span>Background</span><input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} /></label>
              <button
                type="button"
                onClick={async () => {
                  if (!canvasRef.current) return;
                  const blob = await canvasToBlob(canvasRef.current, 'image/png');
                  downloadBlob(blob, `${file.name}-waveform.png`);
                }}
                className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-3.5 py-2 font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> Download Waveform PNG
              </button>
            </div>
          )}

          <canvas ref={canvasRef} className="w-full rounded-lg border border-[var(--border-plate)]" />
          <audio controls src={audioUrl} className="w-full" />

          {mode === 'inspector' && metrics && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 font-mono text-xs">
              {[
                ['Duration', `${buf.duration.toFixed(2)}s`],
                ['Sample Rate', `${buf.sampleRate.toLocaleString()} Hz`],
                ['Channels', buf.numberOfChannels === 1 ? 'Mono (1)' : `Stereo (${buf.numberOfChannels})`],
                ['File Size', formatBytes(file.size)],
                ['Peak Level', `${metrics.peakDb} dBFS`],
                ['RMS Level', `${metrics.rmsDb} dBFS`],
                ['Samples', buf.length.toLocaleString()],
                ['MIME Type', file.type || 'audio/*'],
              ].map(([k, v]) => (
                <div key={k} className="glass-recessed rounded-lg p-3">
                  <div className="text-[10px] uppercase text-[var(--text-muted)]">{k}</div>
                  <div className="mt-0.5 font-bold break-all">{v}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 2. AUDIO SPECTROGRAM ---------------- */
export const AudioSpectrogramTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [domHz, setDomHz] = useState<number | null>(null);
  const [err, setErr] = useState('');

  const analyze = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    onRecordFile(f);
    setErr('');
    try {
      const buf = await decodeMediaAudio(f);
      const data = buf.getChannelData(0);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const cols = 200;
      const bins = 64;
      canvas.width = cols * 4;
      canvas.height = bins * 3;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const fftSize = 256;
      const step = Math.max(fftSize, Math.floor((data.length - fftSize) / cols));
      let bestBin = 1;
      let bestEnergy = 0;

      for (let c = 0; c < cols; c++) {
        const start = c * step;
        for (let k = 1; k <= bins; k++) {
          let re = 0, im = 0;
          for (let n = 0; n < fftSize && start + n < data.length; n++) {
            const angle = (-2 * Math.PI * k * n) / fftSize;
            const v = data[start + n];
            re += v * Math.cos(angle);
            im += v * Math.sin(angle);
          }
          const mag = Math.sqrt(re * re + im * im) / fftSize;
          if (mag > bestEnergy) { bestEnergy = mag; bestBin = k; }
          const intensity = Math.min(255, Math.round(mag * 1800));
          ctx.fillStyle = `rgb(${intensity}, ${Math.round(intensity * 0.4)}, ${Math.max(24, 180 - intensity)})`;
          ctx.fillRect(c * 4, (bins - k) * 3, 4, 3);
        }
      }
      setDomHz(Math.round((bestBin * buf.sampleRate) / fftSize));
    } catch {
      setErr('Could not decode audio stream in this browser.');
      setDomHz(null);
    }
  };

  useEffect(() => {
    if (initialPayload?.file) void analyze([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  return (
    <div className="space-y-4">
      <ToolFileDrop accept="audio/*,video/*" label="Drop an audio file to compute frequency spectrogram" hint="Visualizes frequency energy over time locally" onFiles={(f) => void analyze(f)} />
      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}
      {domHz !== null && (
        <div className="font-mono text-xs text-[var(--accent)] font-bold">
          Dominant peak frequency: ~{domHz} Hz
        </div>
      )}
      <canvas ref={canvasRef} className="w-full rounded-lg border border-[var(--border-plate)] bg-[#181817] min-h-[160px]" />
    </div>
  );
};

/* ---------------- 3. AUDIO TRIMMER & DSP SUITE (12 WAV TOOLS) ---------------- */
export type AudioDspMode =
  | 'trim'
  | 'extract-audio'
  | 'volume'
  | 'fade'
  | 'speed'
  | 'tempo'
  | 'pitch'
  | 'reverse'
  | 'normalize'
  | 'remove-silence'
  | 'stereo-mono'
  | 'convert';

export const AudioDspSuiteTool: React.FC<{
  mode: AudioDspMode;
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const waveRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [buf, setBuf] = useState<AudioBuffer | null>(null);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(10);
  const [gainDb, setGainDb] = useState(mode === 'volume' ? 6 : 0);
  const [fadeInSec, setFadeInSec] = useState(mode === 'fade' ? 1.5 : 0);
  const [fadeOutSec, setFadeOutSec] = useState(mode === 'fade' ? 1.5 : 0);
  const [rate, setRate] = useState(1.25);
  const [semitones, setSemitones] = useState(3);
  const [targetDb, setTargetDb] = useState(-1);
  const [silenceDb, setSilenceDb] = useState(-40);
  const [channelOp, setChannelOp] = useState<'mono' | 'dup-stereo' | 'swap' | 'left' | 'right'>('mono');
  const [bitDepth, setBitDepth] = useState<16 | 24 | 32>(16);
  const [targetSr, setTargetSr] = useState<number>(44100);
  const [outUrl, setOutUrl] = useState('');
  const [outInfo, setOutInfo] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const load = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setErr('');
    setOutUrl('');
    setOutInfo('');
    try {
      const decoded = await decodeMediaAudio(f);
      setBuf(decoded);
      setStartSec(0);
      setEndSec(Number(decoded.duration.toFixed(2)));
      setTargetSr(decoded.sampleRate);
    } catch {
      setBuf(null);
      setErr('Could not decode an audio stream from this file in the current browser.');
    }
  };

  useEffect(() => {
    if (initialPayload?.file) void load(initialPayload.file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  useEffect(() => {
    if (!buf || !waveRef.current) return;
    waveRef.current.width = 900;
    waveRef.current.height = 140;
    const sRatio = buf.duration > 0 ? startSec / buf.duration : 0;
    const eRatio = buf.duration > 0 ? endSec / buf.duration : 1;
    drawWaveformOnCanvas(waveRef.current, buf, '#eb5219', '#181817', sRatio, eRatio);
  }, [buf, startSec, endSec]);

  const processAndExport = async () => {
    if (!buf || !file) return;
    setBusy(true);
    try {
      let working = buf;
      if (mode === 'convert' && targetSr !== buf.sampleRate) {
        working = await resampleAudioBuffer(buf, targetSr);
      }

      const sr = working.sampleRate;
      const numCh = working.numberOfChannels;
      const isTrimMode = mode === 'trim' || mode === 'extract-audio';
      const sSample = isTrimMode ? Math.max(0, Math.floor(startSec * sr)) : 0;
      const eSample = isTrimMode ? Math.min(working.length, Math.max(sSample + 1, Math.floor(endSec * sr))) : working.length;
      let channels = Array.from({ length: numCh }, (_, c) => working.getChannelData(c).slice(sSample, eSample));

      if (mode === 'reverse') {
        channels = channels.map((ch) => new Float32Array(ch).reverse());
      } else if (mode === 'speed') {
        const outLen = Math.max(1, Math.floor(channels[0].length / rate));
        channels = channels.map((ch) => {
          const out = new Float32Array(outLen);
          for (let i = 0; i < outLen; i++) {
            const idx = i * rate;
            const i0 = Math.floor(idx);
            const frac = idx - i0;
            const s0 = ch[i0] ?? 0;
            const s1 = ch[Math.min(ch.length - 1, i0 + 1)] ?? s0;
            out[i] = s0 + (s1 - s0) * frac;
          }
          return out;
        });
      } else if (mode === 'tempo') {
        channels = channels.map((ch) => timeStretchOverlapAdd(ch, rate));
      } else if (mode === 'pitch') {
        const pitchRatio = 2 ** (semitones / 12);
        channels = channels.map((ch) => {
          const stretched = timeStretchOverlapAdd(ch, 1 / pitchRatio);
          const out = new Float32Array(ch.length);
          for (let i = 0; i < out.length; i++) {
            const idx = (i / out.length) * stretched.length;
            out[i] = stretched[Math.min(stretched.length - 1, Math.floor(idx))];
          }
          return out;
        });
      } else if (mode === 'normalize') {
        let peak = 0;
        channels.forEach((ch) => {
          for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
        });
        const targetAmp = 10 ** (targetDb / 20);
        const mult = peak > 1e-6 ? targetAmp / peak : 1;
        channels = channels.map((ch) => ch.map((v) => Math.max(-1, Math.min(1, v * mult))));
      } else if (mode === 'remove-silence') {
        const thresh = 10 ** (silenceDb / 20);
        const keepIndices: number[] = [];
        const win = Math.max(1, Math.floor(sr * 0.05));
        for (let i = 0; i < channels[0].length; i += win) {
          let maxAbs = 0;
          for (let j = i; j < Math.min(channels[0].length, i + win); j++) {
            maxAbs = Math.max(maxAbs, Math.abs(channels[0][j]));
          }
          if (maxAbs >= thresh) {
            for (let j = i; j < Math.min(channels[0].length, i + win); j++) keepIndices.push(j);
          }
        }
        if (keepIndices.length > 0) {
          channels = channels.map((ch) => Float32Array.from(keepIndices, (idx) => ch[idx]));
        }
      } else if (mode === 'stereo-mono') {
        const L = channels[0];
        const R = channels[1] ?? channels[0];
        if (channelOp === 'mono') {
          const m = new Float32Array(L.length);
          for (let i = 0; i < L.length; i++) m[i] = (L[i] + R[i]) * 0.5;
          channels = [m];
        } else if (channelOp === 'dup-stereo') {
          channels = [L, new Float32Array(L)];
        } else if (channelOp === 'swap') {
          channels = [R, L];
        } else if (channelOp === 'left') {
          channels = [L];
        } else {
          channels = [R];
        }
      }

      // Apply gain & fades when applicable
      const linGain = 10 ** (gainDb / 20);
      const fiSamples = Math.floor(fadeInSec * sr);
      const foSamples = Math.floor(fadeOutSec * sr);
      channels = channels.map((ch) => {
        const out = new Float32Array(ch.length);
        for (let i = 0; i < ch.length; i++) {
          let g = linGain;
          if (fiSamples > 0 && i < fiSamples) g *= i / fiSamples;
          if (foSamples > 0 && i >= ch.length - foSamples) g *= (ch.length - i) / foSamples;
          out[i] = Math.max(-1, Math.min(1, ch[i] * g));
        }
        return out;
      });

      const finalBuf = createAudioBufferFromChannels(channels, sr);
      const wavBlob = encodeAudioBufferToWav(finalBuf, mode === 'convert' ? bitDepth : 16);
      setOutUrl(URL.createObjectURL(wavBlob));
      setOutInfo(`${finalBuf.duration.toFixed(2)}s · ${sr} Hz · ${channels.length}ch · ${formatBytes(wavBlob.size)}`);
      downloadBlob(wavBlob, `${file.name.replace(/\.[^.]+$/, '')}-${mode}.wav`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop
        accept={mode === 'extract-audio' ? 'video/*,audio/*' : 'audio/*,video/*'}
        label={
          mode === 'extract-audio'
            ? 'Drop a video file to extract its soundtrack'
            : 'Drop an audio file (or video to process its soundtrack)'
        }
        hint="Runs locally via Web Audio API and exports clean WAV"
        onFiles={(f) => { if (f[0]) void load(f[0]); }}
      />
      {err && <div className="text-xs font-mono text-rose-500">{err}</div>}

      {buf && (
        <div className="space-y-4">
          <canvas ref={waveRef} className="w-full rounded-lg border border-[var(--border-plate)]" />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            {(mode === 'trim' || mode === 'extract-audio') && (
              <>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Start (sec)</span><span className="font-mono">{startSec.toFixed(2)}s</span></div>
                  <input type="range" min={0} max={buf.duration} step={0.05} value={startSec} onChange={(e) => setStartSec(Math.min(endSec - 0.1, Number(e.target.value)))} className="w-full" />
                </label>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>End (sec)</span><span className="font-mono">{endSec.toFixed(2)}s</span></div>
                  <input type="range" min={0} max={buf.duration} step={0.05} value={endSec} onChange={(e) => setEndSec(Math.max(startSec + 0.1, Number(e.target.value)))} className="w-full" />
                </label>
              </>
            )}
            {(mode === 'trim' || mode === 'extract-audio' || mode === 'volume') && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>Volume Gain</span><span className="font-mono">{gainDb >= 0 ? `+${gainDb}` : gainDb} dB</span></div>
                <input type="range" min={-24} max={18} step={0.5} value={gainDb} onChange={(e) => setGainDb(Number(e.target.value))} className="w-full" />
              </label>
            )}
            {(mode === 'trim' || mode === 'extract-audio' || mode === 'volume' || mode === 'fade') && (
              <>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Fade In</span><span className="font-mono">{fadeInSec}s</span></div>
                  <input type="range" min={0} max={10} step={0.1} value={fadeInSec} onChange={(e) => setFadeInSec(Number(e.target.value))} className="w-full" />
                </label>
                <label className="glass-recessed rounded-lg p-3 space-y-1">
                  <div className="flex justify-between"><span>Fade Out</span><span className="font-mono">{fadeOutSec}s</span></div>
                  <input type="range" min={0} max={10} step={0.1} value={fadeOutSec} onChange={(e) => setFadeOutSec(Number(e.target.value))} className="w-full" />
                </label>
              </>
            )}
            {(mode === 'speed' || mode === 'tempo') && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>{mode === 'speed' ? 'Speed Multiplier' : 'Tempo (Keep Pitch)'}</span><span className="font-mono">{rate}×</span></div>
                <input type="range" min={0.5} max={2.5} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full" />
              </label>
            )}
            {mode === 'pitch' && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>Pitch Shift</span><span className="font-mono">{semitones >= 0 ? `+${semitones}` : semitones} st</span></div>
                <input type="range" min={-12} max={12} step={1} value={semitones} onChange={(e) => setSemitones(Number(e.target.value))} className="w-full" />
              </label>
            )}
            {mode === 'normalize' && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>Target Peak</span><span className="font-mono">{targetDb} dBFS</span></div>
                <input type="range" min={-12} max={0} step={0.5} value={targetDb} onChange={(e) => setTargetDb(Number(e.target.value))} className="w-full" />
              </label>
            )}
            {mode === 'remove-silence' && (
              <label className="glass-recessed rounded-lg p-3 space-y-1">
                <div className="flex justify-between"><span>Silence Threshold</span><span className="font-mono">{silenceDb} dBFS</span></div>
                <input type="range" min={-60} max={-15} step={1} value={silenceDb} onChange={(e) => setSilenceDb(Number(e.target.value))} className="w-full" />
              </label>
            )}
            {mode === 'stereo-mono' && (
              <select value={channelOp} onChange={(e) => setChannelOp(e.target.value as typeof channelOp)} className="glass-pill rounded-lg px-3 py-2 font-semibold bg-transparent">
                <option value="mono" className="bg-white dark:bg-slate-900">Mix Stereo → Mono</option>
                <option value="dup-stereo" className="bg-white dark:bg-slate-900">Duplicate Mono → Stereo</option>
                <option value="swap" className="bg-white dark:bg-slate-900">Swap L / R Channels</option>
                <option value="left" className="bg-white dark:bg-slate-900">Extract Left Channel</option>
                <option value="right" className="bg-white dark:bg-slate-900">Extract Right Channel</option>
              </select>
            )}
            {mode === 'convert' && (
              <>
                <select value={bitDepth} onChange={(e) => setBitDepth(Number(e.target.value) as 16 | 24 | 32)} className="glass-pill rounded-lg px-3 py-2 font-semibold bg-transparent">
                  <option value={16} className="bg-white dark:bg-slate-900">16-bit PCM WAV</option>
                  <option value={24} className="bg-white dark:bg-slate-900">24-bit PCM WAV</option>
                  <option value={32} className="bg-white dark:bg-slate-900">32-bit Float WAV</option>
                </select>
                <select value={targetSr} onChange={(e) => setTargetSr(Number(e.target.value))} className="glass-pill rounded-lg px-3 py-2 font-semibold bg-transparent">
                  {[16000, 22050, 44100, 48000, 96000].map((sr) => (
                    <option key={sr} value={sr} className="bg-white dark:bg-slate-900">{sr.toLocaleString()} Hz</option>
                  ))}
                </select>
              </>
            )}
          </div>

          <button type="button" disabled={busy} onClick={() => void processAndExport()} className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold">
            <Download className="h-3.5 w-3.5" />
            {busy ? 'Processing...' : 'Process & Download WAV'}
          </button>

          {outUrl && (
            <div className="glass-recessed rounded-lg p-3.5 space-y-2">
              <div className="font-mono text-xs text-[var(--led-green)] font-semibold">{outInfo}</div>
              <audio controls src={outUrl} className="w-full" />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/* ---------------- 4. AUDIO JOINER ---------------- */
export const AudioJoinerTool: React.FC<{
  initialPayload?: DroppedPayload;
  onRecordFile: (f: File) => void;
}> = ({ initialPayload, onRecordFile }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [gapSec, setGapSec] = useState(0.5);
  const [crossfadeSec, setCrossfadeSec] = useState(0);
  const [outUrl, setOutUrl] = useState('');
  const [busy, setBusy] = useState(false);

  const add = (incoming: File[]) => {
    incoming.forEach(onRecordFile);
    setFiles((prev) => [...prev, ...incoming]);
    setOutUrl('');
  };

  useEffect(() => {
    if (initialPayload?.files && initialPayload.files.length > 0) add(initialPayload.files);
    else if (initialPayload?.file) add([initialPayload.file]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file, initialPayload?.files]);

  const joinAndExport = async () => {
    if (files.length === 0) return;
    setBusy(true);
    try {
      const decoded = await Promise.all(files.map(decodeMediaAudio));
      const sr = decoded[0].sampleRate;
      const resampled = await Promise.all(decoded.map((b) => resampleAudioBuffer(b, sr)));
      const useCrossfade = crossfadeSec > 0;
      const gapSamples = useCrossfade ? 0 : Math.max(0, Math.round(gapSec * sr));
      const xfSamples = useCrossfade ? Math.round(crossfadeSec * sr) : 0;

      let totalLen = 0;
      resampled.forEach((b, idx) => {
        if (idx === 0) {
          totalLen += b.length;
        } else if (useCrossfade) {
          const overlap = Math.min(xfSamples, b.length, resampled[idx - 1].length);
          totalLen += b.length - overlap;
        } else {
          totalLen += gapSamples + b.length;
        }
      });

      const L = new Float32Array(Math.max(1, totalLen));
      const R = new Float32Array(Math.max(1, totalLen));
      let cursor = 0;
      resampled.forEach((b, idx) => {
        const ch0 = b.getChannelData(0);
        const ch1 = b.numberOfChannels > 1 ? b.getChannelData(1) : ch0;
        const overlap = idx > 0 && useCrossfade ? Math.min(xfSamples, b.length, resampled[idx - 1].length) : 0;
        const startPos = Math.max(0, cursor - overlap);

        for (let i = 0; i < b.length; i++) {
          let fadeIn = 1;
          if (overlap > 0 && i < overlap) fadeIn = i / overlap;
          const fadeOut = overlap > 0 && i < overlap ? 1 - i / overlap : 1;
          const pos = startPos + i;
          if (idx > 0 && i < overlap) {
            L[pos] = L[pos] * fadeOut + ch0[i] * fadeIn;
            R[pos] = R[pos] * fadeOut + ch1[i] * fadeIn;
          } else {
            L[pos] = ch0[i];
            R[pos] = ch1[i];
          }
        }
        cursor = startPos + b.length + gapSamples;
      });
      const wav = encodeAudioBufferToWav(createAudioBufferFromChannels([L, R], sr), 16);
      setOutUrl(URL.createObjectURL(wav));
      downloadBlob(wav, 'joined-audio.wav');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ToolFileDrop multiple accept="audio/*" label="Drop 2+ audio files to join sequentially" hint="Resampled and merged in memory as 16-bit WAV" onFiles={add} />
      {files.length > 0 && (
        <div className="glass-recessed rounded-lg p-4 space-y-3">
          {files.map((f, i) => (
            <div key={i} className="flex items-center justify-between text-xs font-mono">
              <span>{i + 1}. {f.name} ({formatBytes(f.size)})</span>
              <button type="button" onClick={() => setFiles((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500"><Trash2 className="h-3.5 w-3.5" /></button>
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border-plate)] text-xs">
            <label className="flex items-center gap-2"><span>Gap (sec)</span><input type="number" step="0.1" min={0} value={gapSec} onChange={(e) => { setGapSec(Math.max(0, Number(e.target.value))); setCrossfadeSec(0); }} className="glass-panel w-16 rounded px-2 py-1 font-mono" /></label>
            <label className="flex items-center gap-2"><span>Crossfade (sec)</span><input type="number" step="0.1" min={0} max={5} value={crossfadeSec} onChange={(e) => setCrossfadeSec(Math.max(0, Math.min(5, Number(e.target.value))))} className="glass-panel w-16 rounded px-2 py-1 font-mono" /></label>
            <button type="button" disabled={busy} onClick={() => void joinAndExport()} className="hw-primary ml-auto inline-flex items-center gap-1 rounded-md px-4 py-2 font-semibold">
              <Download className="h-3.5 w-3.5" /> {busy ? 'Merging...' : 'Merge & Download WAV'}
            </button>
          </div>
          {outUrl && <audio controls src={outUrl} className="w-full pt-1" />}
        </div>
      )}
    </div>
  );
};

/* ---------------- 5. FREQUENCY SWEEP, BINAURAL BEATS & DTMF ---------------- */
const DTMF_FREQS: Record<string, [number, number]> = {
  '1': [697, 1209], '2': [697, 1336], '3': [697, 1477], A: [697, 1633],
  '4': [770, 1209], '5': [770, 1336], '6': [770, 1477], B: [770, 1633],
  '7': [852, 1209], '8': [852, 1336], '9': [852, 1477], C: [852, 1633],
  '*': [941, 1209], '0': [941, 1336], '#': [941, 1477], D: [941, 1633],
};

export const AudioSynthSuiteTool: React.FC<{ mode: 'sweep' | 'binaural' | 'dtmf' }> = ({ mode }) => {
  const [playing, setPlaying] = useState(false);
  const [startHz, setStartHz] = useState(100);
  const [endHz, setEndHz] = useState(4000);
  const [sweepSec, setSweepSec] = useState(5);
  const [baseHz, setBaseHz] = useState(200);
  const [beatHz, setBeatHz] = useState(10);
  const [dialStr, setDialStr] = useState('555-0199');
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => () => stopRef.current?.(), []);

  const stop = () => {
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
  };

  const playDtmfKey = (key: string, durationMs = 180) => {
    const pair = DTMF_FREQS[key.toUpperCase()];
    if (!pair) return;
    const ctx = new AudioContext();
    const g = ctx.createGain();
    g.gain.value = 0.14;
    g.connect(ctx.destination);
    const o1 = ctx.createOscillator();
    const o2 = ctx.createOscillator();
    o1.frequency.value = pair[0];
    o2.frequency.value = pair[1];
    o1.connect(g);
    o2.connect(g);
    o1.start();
    o2.start();
    setTimeout(() => {
      o1.stop();
      o2.stop();
      void ctx.close();
    }, durationMs);
  };

  if (mode === 'dtmf') {
    const keys = ['1', '2', '3', 'A', '4', '5', '6', 'B', '7', '8', '9', 'C', '*', '0', '#', 'D'];
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          <input type="text" value={dialStr} onChange={(e) => setDialStr(e.target.value)} className="glass-recessed flex-1 rounded-md px-3.5 py-2 font-mono text-sm" />
          <button
            type="button"
            onClick={() => {
              const chars = Array.from(dialStr).filter((c) => DTMF_FREQS[c.toUpperCase()]);
              chars.forEach((c, idx) => setTimeout(() => playDtmfKey(c, 160), idx * 220));
            }}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Play className="h-3.5 w-3.5" /> Dial Sequence
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2 max-w-xs">
          {keys.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => {
                setDialStr((s) => s + k);
                playDtmfKey(k);
              }}
              className="glass-pill rounded-lg py-3 font-mono text-sm font-bold hover:text-[var(--accent)]"
            >
              {k}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const toggle = () => {
    if (playing) { stop(); return; }
    const ctx = new AudioContext();
    const g = ctx.createGain();
    g.gain.value = 0.14;
    g.connect(ctx.destination);

    if (mode === 'sweep') {
      const osc = ctx.createOscillator();
      osc.frequency.setValueAtTime(Math.max(20, startHz), ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), ctx.currentTime + sweepSec);
      osc.connect(g);
      osc.start();
      osc.stop(ctx.currentTime + sweepSec);
      const t = setTimeout(() => {
        void ctx.close();
        setPlaying(false);
      }, sweepSec * 1000);
      stopRef.current = () => { clearTimeout(t); osc.stop(); void ctx.close(); };
    } else {
      const oL = ctx.createOscillator();
      const oR = ctx.createOscillator();
      const pL = ctx.createStereoPanner();
      const pR = ctx.createStereoPanner();
      pL.pan.value = -1;
      pR.pan.value = 1;
      oL.frequency.value = baseHz;
      oR.frequency.value = baseHz + beatHz;
      oL.connect(pL).connect(g);
      oR.connect(pR).connect(g);
      oL.start();
      oR.start();
      stopRef.current = () => { oL.stop(); oR.stop(); void ctx.close(); };
    }
    setPlaying(true);
  };

  return (
    <div className="space-y-4">
      {mode === 'sweep' ? (
        <div className="grid grid-cols-3 gap-3 text-xs">
          <label className="space-y-1"><span>Start (Hz)</span><input type="number" value={startHz} onChange={(e) => setStartHz(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>End (Hz)</span><input type="number" value={endHz} onChange={(e) => setEndHz(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          <label className="space-y-1"><span>Duration (s)</span><input type="number" min={1} max={30} value={sweepSec} onChange={(e) => setSweepSec(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {[['Delta (2 Hz)', 2], ['Theta (6 Hz)', 6], ['Alpha (10 Hz)', 10], ['Beta (18 Hz)', 18]].map(([lbl, b]) => (
              <button key={String(lbl)} type="button" onClick={() => setBeatHz(b as number)} className={`rounded px-3 py-1.5 font-semibold ${beatHz === b ? 'hw-primary' : 'glass-pill'}`}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1"><span>Left Ear Base (Hz)</span><input type="number" value={baseHz} onChange={(e) => setBaseHz(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
            <label className="space-y-1"><span>Beat Offset (Hz) → Right {baseHz + beatHz} Hz</span><input type="number" value={beatHz} onChange={(e) => setBeatHz(Number(e.target.value))} className="glass-recessed w-full rounded px-3 py-2 font-mono" /></label>
          </div>
        </div>
      )}
      <button type="button" onClick={toggle} className="hw-primary inline-flex items-center gap-2 rounded-md px-5 py-2.5 text-xs font-semibold">
        {playing ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {playing ? 'Stop' : mode === 'sweep' ? 'Play Frequency Sweep' : 'Play Binaural Beats'}
      </button>
    </div>
  );
};
