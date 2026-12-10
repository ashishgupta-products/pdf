import React, { useState, useEffect } from 'react';
import { PDFDocument } from 'pdf-lib';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import { Download, Lock, Unlock, ShieldAlert } from 'lucide-react';
import { ToolFileDrop, downloadBlob } from './toolUtils';
import { buildPdfFromCanvases, renderPageToCanvas } from './pdfEngine';
import * as pdfjsLib from 'pdfjs-dist';
import type { DroppedPayload } from '../types/jellykit';

export const PdfPasswordSecurityTool: React.FC<{
  mode: 'protect' | 'unlock' | 'change' | 'restrict';
  initialPayload?: DroppedPayload;
  onRecordFile: (file: File) => void;
}> = ({ mode, initialPayload, onRecordFile }) => {
  const [file, setFile] = useState<File | null>(null);
  const [bytes, setBytes] = useState<Uint8Array | null>(null);

  const [currentPass, setCurrentPass] = useState('');
  const [userPass, setUserPass] = useState('');
  const [ownerPass, setOwnerPass] = useState('');

  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(mode !== 'restrict');
  const [allowModifying, setAllowModifying] = useState(mode !== 'restrict');
  const [allowAnnotating, setAllowAnnotating] = useState(mode !== 'restrict');

  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFile = async (f: File) => {
    onRecordFile(f);
    setFile(f);
    setBytes(new Uint8Array(await f.arrayBuffer()));
    setStatus(null);
    setError(null);
  };

  useEffect(() => {
    if (initialPayload?.file && initialPayload.file.name.toLowerCase().endsWith('.pdf')) {
      void loadFile(initialPayload.file);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPayload?.file]);

  const decryptToCleanBytes = async (srcBytes: Uint8Array, password: string): Promise<Uint8Array> => {
    // First try pdf-lib ignoreEncryption (handles owner-only restriction PDFs losslessly!)
    if (!password) {
      try {
        const doc = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
        return await doc.save({ useObjectStreams: false });
      } catch {
        // Fallback to PDF.js if encrypted streams require decryption
      }
    }

    const task = pdfjsLib.getDocument({
      data: new Uint8Array(srcBytes),
      password: password || undefined,
    });
    const jsDoc = await task.promise;
    const canvases: HTMLCanvasElement[] = [];
    for (let i = 1; i <= jsDoc.numPages; i++) {
      canvases.push(await renderPageToCanvas(jsDoc, i, 2));
    }
    await jsDoc.cleanup();
    return buildPdfFromCanvases(canvases, 0.92);
  };

  const handleRun = async () => {
    if (!bytes || !file) return;
    setBusy(true);
    setStatus(null);
    setError(null);

    try {
      if (mode === 'unlock') {
        const cleanBytes = await decryptToCleanBytes(bytes, currentPass);
        downloadBlob(
          new Blob([new Uint8Array(cleanBytes)], { type: 'application/pdf' }),
          `unlocked-${file.name}`
        );
        setStatus('Unlocked PDF and removed password/permission restrictions.');
        return;
      }

      let baseBytes = bytes;
      if (mode === 'change') {
        baseBytes = await decryptToCleanBytes(bytes, currentPass);
      } else {
        // Normalize via pdf-lib if unencrypted so encryption header applies cleanly
        const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
        baseBytes = await doc.save({ useObjectStreams: false });
      }

      if (mode === 'protect' && !userPass.trim()) {
        setError('Enter a password to lock this PDF.');
        setBusy(false);
        return;
      }

      if (mode === 'restrict' && !ownerPass.trim()) {
        setError('Enter an owner permissions password.');
        setBusy(false);
        return;
      }

      const effectiveUserPass = mode === 'restrict' ? '' : userPass;
      const effectiveOwnerPass = ownerPass.trim() || userPass || 'jellykit-owner';

      const encrypted = await encryptPDF(baseBytes, effectiveUserPass, {
        ownerPassword: effectiveOwnerPass,
        allowPrinting,
        allowCopying,
        allowModifying,
        allowAnnotating,
        allowFillingForms: allowAnnotating,
        allowExtraction: allowCopying,
        allowAssembly: allowModifying,
        allowHighQualityPrint: allowPrinting,
      });

      downloadBlob(
        new Blob([new Uint8Array(encrypted)], { type: 'application/pdf' }),
        `${mode === 'restrict' ? 'restricted' : 'protected'}-${file.name}`
      );
      setStatus(
        mode === 'restrict'
          ? 'Applied permission restrictions (opens without prompt, restricts actions).'
          : 'Encrypted PDF with 128-bit RC4 password protection locally.'
      );
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Operation failed';
      if (msg.toLowerCase().includes('password')) {
        setError('Incorrect or missing current password for this PDF.');
      } else {
        setError(`Could not process PDF: ${msg}`);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!file) {
    return (
      <ToolFileDrop
        accept="application/pdf,.pdf"
        label={
          mode === 'unlock'
            ? 'Drop a PDF to unlock or remove restrictions'
            : mode === 'restrict'
              ? 'Drop a PDF to restrict printing, copying, or editing'
              : mode === 'change'
                ? 'Drop a protected PDF to change its password'
                : 'Drop a PDF to encrypt with a password'
        }
        hint="All encryption and decryption runs 100% locally in your browser"
        onFiles={(fs) => void loadFile(fs[0])}
      />
    );
  }

  return (
    <div className="glass-recessed rounded-md p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
        {mode === 'unlock' ? (
          <Unlock className="h-4 w-4 text-[var(--led-green)]" />
        ) : mode === 'restrict' ? (
          <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
        ) : (
          <Lock className="h-4 w-4 text-[var(--accent)]" />
        )}
        <span>{file.name}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {(mode === 'unlock' || mode === 'change') && (
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Current Password (leave blank if only permission-locked)
            </span>
            <input
              type="password"
              value={currentPass}
              onChange={(e) => setCurrentPass(e.target.value)}
              placeholder="Current open password"
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        )}

        {(mode === 'protect' || mode === 'change') && (
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              {mode === 'change' ? 'New Open Password' : 'Open Password'}
            </span>
            <input
              type="password"
              value={userPass}
              onChange={(e) => setUserPass(e.target.value)}
              placeholder="Password required to open PDF"
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        )}

        {mode !== 'unlock' && (
          <label className="space-y-1">
            <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
              Owner / Permissions Password
            </span>
            <input
              type="password"
              value={ownerPass}
              onChange={(e) => setOwnerPass(e.target.value)}
              placeholder={mode === 'restrict' ? 'Required owner password' : 'Optional owner password'}
              className="glass-pill w-full rounded px-3 py-2 text-xs bg-transparent"
            />
          </label>
        )}
      </div>

      {mode !== 'unlock' && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          {[
            { label: 'Allow Printing', val: allowPrinting, set: setAllowPrinting },
            { label: 'Allow Copying Text', val: allowCopying, set: setAllowCopying },
            { label: 'Allow Editing', val: allowModifying, set: setAllowModifying },
            { label: 'Allow Annotating', val: allowAnnotating, set: setAllowAnnotating },
          ].map((perm) => (
            <label
              key={perm.label}
              className="flex items-center gap-2 rounded border border-[var(--border-plate)] bg-[var(--surface-plate)] px-3 py-2 text-xs cursor-pointer"
            >
              <input
                type="checkbox"
                checked={perm.val}
                onChange={(e) => perm.set(e.target.checked)}
              />
              <span>{perm.label}</span>
            </label>
          ))}
        </div>
      )}

      {error && <p className="text-xs font-medium text-[var(--accent)]">{error}</p>}
      {status && <p className="font-mono text-xs text-[var(--led-green)]">{status}</p>}

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleRun()}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold disabled:opacity-50"
        >
          <Download className="h-3.5 w-3.5" />
          {busy
            ? 'Processing...'
            : mode === 'unlock'
              ? 'Unlock & Download PDF'
              : mode === 'restrict'
                ? 'Restrict & Download PDF'
                : 'Encrypt & Download PDF'}
        </button>
        <button
          type="button"
          onClick={() => {
            setFile(null);
            setBytes(null);
            setError(null);
            setStatus(null);
          }}
          className="glass-pill rounded-md px-3 py-2 text-xs text-[var(--text-secondary)]"
        >
          New PDF
        </button>
      </div>
    </div>
  );
};
