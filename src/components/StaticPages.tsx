import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Star,
  ShieldCheck,
  Cpu,
  WifiOff,
  Lock,
  Trash2,
  Sun,
  Moon,
  Mail,
  Coffee,
} from 'lucide-react';
import { LANGUAGES, TOOLS, formatBytes, getCategoryMeta } from '../data/catalog';
import { CategoryIcon } from './GlassUI';
import type { RecentFileEntry, ThemeMode } from '../types/jellykit';

export const RecentFilesPage: React.FC<{
  recentFiles: RecentFileEntry[];
  onClear: () => void;
  onOpenTool: (toolId: string) => void;
  onBack: () => void;
}> = ({ recentFiles, onClear, onOpenTool, onBack }) => (
  <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-5">
    <button
      type="button"
      onClick={onBack}
      className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back</span>
    </button>

    <div className="glass-panel rounded-lg p-6 space-y-5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Clock className="h-5 w-5 text-[var(--text-muted)]" />
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Recent files</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Stored locally in browser storage on this device.
            </p>
          </div>
        </div>
        {recentFiles.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--accent)]"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>
        )}
      </div>

      {recentFiles.length === 0 ? (
        <div className="glass-recessed rounded-md p-10 text-center font-mono text-xs text-[var(--text-muted)]">
          NO FILES PROCESSED YET
        </div>
      ) : (
        <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
          {recentFiles.map((entry) => (
            <button
              key={entry.id}
              type="button"
              onClick={() => onOpenTool(entry.toolId)}
              className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-black/4 dark:hover:bg-white/5 transition"
            >
              <div className="min-w-0">
                <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                  {entry.name}
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  {entry.toolName} · {formatBytes(entry.size)} ·{' '}
                  {new Date(entry.timestamp).toLocaleString()}
                </div>
              </div>
              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
            </button>
          ))}
        </div>
      )}
    </div>
  </div>
);

export const FavoritesPage: React.FC<{
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
  onOpenTool: (toolId: string) => void;
  onBack: () => void;
}> = ({ favorites, onToggleFavorite, onOpenTool, onBack }) => {
  const favTools = TOOLS.filter((t) => favorites.includes(t.id));
  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-5">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      <div className="glass-panel rounded-lg p-6 space-y-5">
        <div className="flex items-center gap-3">
          <Star className="h-5 w-5 text-[var(--text-muted)]" />
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">Your tools</h1>
            <p className="text-xs text-[var(--text-muted)]">
              Pinned favorites saved locally in your browser.
            </p>
          </div>
        </div>

        {favTools.length === 0 ? (
          <div className="glass-recessed rounded-md p-10 text-center font-mono text-xs text-[var(--text-muted)]">
            NO FAVORITES STARRED YET
          </div>
        ) : (
          <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
            {favTools.map((tool) => {
              const cat = getCategoryMeta(tool.category);
              return (
                <div
                  key={tool.id}
                  className="flex items-center justify-between gap-3 px-4 py-3"
                >
                  <button
                    type="button"
                    onClick={() => onOpenTool(tool.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left hover:opacity-80 transition"
                  >
                    <CategoryIcon
                      categoryId={tool.category}
                      className="h-4 w-4 shrink-0 text-[var(--text-muted)]"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {tool.name}
                      </div>
                      <div className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        {cat.shortName}
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavorite(tool.id)}
                    aria-label={`Unstar ${tool.name}`}
                    className="p-1 text-[var(--accent)] hover:opacity-75 transition"
                  >
                    <Star className="h-3.5 w-3.5 fill-[var(--accent)]" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export const PrivacyPage: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-5">
    <button
      type="button"
      onClick={onBack}
      className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back</span>
    </button>

    <div className="glass-obsidian rounded-lg p-6 sm:p-8 text-[#f2f0ea] space-y-6">
      <div className="space-y-2">
        <div className="font-mono text-xs text-[var(--accent)]">PRIVACY SPECIFICATION</div>
        <h1 className="text-2xl font-semibold">How local processing works</h1>
        <p className="text-sm text-white/70 leading-relaxed">
          Every utility runs inside your browser tab using native Web APIs. Nothing is sent to
          a backend server.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {[
          {
            icon: ShieldCheck,
            title: 'Canvas & Blobs for Images',
            desc: 'Photo edits, resizing, format conversion, and compression execute directly in browser memory.',
          },
          {
            icon: Lock,
            title: 'In-Browser PDF & ZIP',
            desc: 'pdf-lib and JSZip process document bytes and archives in local Uint8Array buffers.',
          },
          {
            icon: Cpu,
            title: 'Web Crypto API',
            desc: 'Passwords use crypto.getRandomValues and hashes compute with SubtleCrypto.',
          },
          {
            icon: WifiOff,
            title: 'Works Offline',
            desc: 'Tools continue working cleanly even when disconnected.',
          },
        ].map((item) => (
          <div
            key={item.title}
            className="rounded-md bg-[#111110] border border-white/10 p-4 space-y-1.5"
          >
            <item.icon className="h-4 w-4 text-[#38b86d]" />
            <h2 className="text-sm font-medium">{item.title}</h2>
            <p className="text-xs text-white/65 leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  </div>
);

export const SettingsPage: React.FC<{
  theme: ThemeMode;
  language: string;
  onToggleTheme: () => void;
  onChangeLanguage: (code: string) => void;
  onResetWorkspace: () => void;
  onBack: () => void;
}> = ({ theme, language, onToggleTheme, onChangeLanguage, onResetWorkspace, onBack }) => (
  <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-5">
    <button
      type="button"
      onClick={onBack}
      className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back</span>
    </button>

    <div className="glass-panel rounded-lg p-6 space-y-5">
      <h1 className="text-lg font-semibold text-[var(--text-primary)]">Settings</h1>

      <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
        <div className="flex items-center justify-between p-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Chassis Finish</div>
            <div className="text-xs text-[var(--text-muted)]">
              Light anodized aluminum or dark graphite finish.
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="glass-pill inline-flex items-center gap-2 rounded-md px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)]"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 p-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">Language</div>
            <div className="text-xs text-[var(--text-muted)]">
              Preference saved locally.
            </div>
          </div>
          <select
            id="settings-language"
            name="settings-language"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value)}
            className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] bg-transparent focus:outline-none"
          >
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code} className="bg-[var(--surface-plate)]">
                {l.label} ({l.nativeName})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center justify-between p-4">
          <div>
            <div className="text-sm font-medium text-[var(--text-primary)]">
              Reset workspace data
            </div>
            <div className="text-xs text-[var(--text-muted)]">
              Clears recent files and favorites from local storage.
            </div>
          </div>
          <button
            type="button"
            onClick={onResetWorkspace}
            className="glass-pill rounded-md px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  </div>
);

export const ContactPage: React.FC<{ onBack: () => void }> = ({ onBack }) => (
  <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-5">
    <button
      type="button"
      onClick={onBack}
      className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back</span>
    </button>

    <div className="glass-panel rounded-lg p-6 space-y-4">
      <div className="flex items-center gap-3">
        <Mail className="h-5 w-5 text-[var(--text-muted)]" />
        <div>
          <h1 className="text-lg font-semibold text-[var(--text-primary)]">Contact & Credits</h1>
          <p className="text-xs text-[var(--text-muted)]">
            Original Jellykit platform by Abhinav Jha (jellykit.site).
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <a
          href="https://x.com/AbhinavXJ"
          target="_blank"
          rel="noreferrer"
          className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          X (@AbhinavXJ)
        </a>
        <a
          href="mailto:abhinavjha10715@gmail.com"
          className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          abhinavjha10715@gmail.com
        </a>
        <a
          href="https://buymeacoffee.com/abhinavxj"
          target="_blank"
          rel="noreferrer"
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>Buy me a coffee</span>
        </a>
      </div>
    </div>
  </div>
);
