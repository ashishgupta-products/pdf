import React, { useEffect, useState } from 'react';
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
  Monitor,
  Mail,
  Coffee,
  BookOpen,
  Bug,
  Lightbulb,
  MessageSquare,
  CheckCircle2,
  XCircle,
  ExternalLink,
} from 'lucide-react';
import { LANGUAGES, TOOLS, formatBytes, getCategoryMeta, getToolById } from '../data/catalog';
import {
  BUY_ME_A_COFFEE_URL,
  CONTACT_EMAIL,
  CREATOR_NAME,
} from '../config/support';
import { useI18n } from '../i18n/I18nContext';
import { BLOG_POSTS, getBlogPostBySlug } from '../data/blogPosts';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import { RouteLink } from './RouteLink';
import type { ActiveRoute, RecentFileEntry, ThemePreference } from '../types/jellykit';

/* ---------------- SHARED STORAGE & CAPABILITY HOOKS ---------------- */
function computeLocalStorageBytes(): number {
  let total = 0;
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      const v = localStorage.getItem(k) ?? '';
      total += (k.length + v.length) * 2;
    }
  } catch {
    // ignore storage access errors
  }
  return total;
}

function useBrowserStorageStats(deps: unknown[] = []) {
  const [usedBytes, setUsedBytes] = useState<number>(() => computeLocalStorageBytes());
  const [quotaBytes, setQuotaBytes] = useState<number>(10 * 1024 * 1024 * 1024);

  useEffect(() => {
    setUsedBytes(computeLocalStorageBytes());
    if (navigator.storage?.estimate) {
      navigator.storage
        .estimate()
        .then((est) => {
          const lsBytes = computeLocalStorageBytes();
          const estUsage = est.usage ?? 0;
          setUsedBytes(Math.max(lsBytes, estUsage));
          if (est.quota) setQuotaBytes(est.quota);
        })
        .catch(() => {
          // keep localStorage byte estimate
        });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { usedBytes, quotaBytes };
}

interface CapabilityRow {
  name: string;
  desc: string;
  supported: boolean;
}

function useBrowserCapabilities(): CapabilityRow[] {
  const [avifSupported, setAvifSupported] = useState(false);

  const webWorkers = typeof Worker !== 'undefined';
  const offscreenCanvas = typeof OffscreenCanvas !== 'undefined';
  const webCrypto = typeof window !== 'undefined' && Boolean(window.crypto?.subtle);
  const fileSystemAccess = typeof window !== 'undefined' && 'showOpenFilePicker' in window;
  const webpSupported = (() => {
    try {
      const c = document.createElement('canvas');
      c.width = 2;
      c.height = 2;
      return c.toDataURL('image/webp').startsWith('data:image/webp');
    } catch {
      return false;
    }
  })();

  useEffect(() => {
    try {
      const c = document.createElement('canvas');
      c.width = 2;
      c.height = 2;
      c.toBlob(
        (blob) => {
          setAvifSupported(Boolean(blob && blob.type === 'image/avif'));
        },
        'image/avif'
      );
    } catch {
      setAvifSupported(false);
    }
  }, []);

  return [
    { name: 'Web Workers', desc: 'background processing', supported: webWorkers },
    { name: 'OffscreenCanvas', desc: 'image processing off the main thread', supported: offscreenCanvas },
    { name: 'Web Crypto', desc: 'SHA hashing and secure random UUIDs', supported: webCrypto },
    { name: 'WebP encoding', desc: 'export images as WebP', supported: webpSupported },
    { name: 'AVIF encoding', desc: 'export images as AVIF', supported: avifSupported },
    { name: 'File System Access', desc: 'native open/save dialogs (optional)', supported: fileSystemAccess },
  ];
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  onChange: () => void;
  label: string;
  onText?: string;
  offText?: string;
}> = ({ checked, onChange, label, onText = 'On', offText = 'Off' }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={onChange}
    className="inline-flex items-center gap-2.5 shrink-0"
  >
    <span className="font-mono text-[11px] font-semibold uppercase text-[var(--text-secondary)]">
      {checked ? onText : offText}
    </span>
    <span
      className={`relative inline-flex h-5 w-9 items-center rounded-full border transition ${
        checked
          ? 'bg-[var(--accent)] border-[var(--accent)]'
          : 'bg-[var(--surface-well)] border-[var(--border-strong)]'
      }`}
    >
      <span
        className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-2xs transition-transform ${
          checked ? 'translate-x-[18px]' : 'translate-x-[3px]'
        }`}
      />
    </span>
  </button>
);

/* ---------------- 1. RECENT FILES PAGE ---------------- */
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
            <RouteLink
              key={entry.id}
              to={{ view: 'tool', toolId: entry.toolId }}
              onNavigate={() => onOpenTool(entry.toolId)}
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
            </RouteLink>
          ))}
        </div>
      )}
    </div>
  </div>
);

/* ---------------- 2. FAVORITES PAGE ---------------- */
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
                  <RouteLink
                    to={{ view: 'tool', toolId: tool.id }}
                    onNavigate={() => onOpenTool(tool.id)}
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
                  </RouteLink>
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

/* ---------------- 3. BLOG INDEX & ARTICLE READER (/blog/) ---------------- */
export const BlogPage: React.FC<{
  slug?: string;
  onNavigate: (route: ActiveRoute) => void;
  onOpenTool: (toolId: string) => void;
  onBack: () => void;
}> = ({ slug, onNavigate, onOpenTool, onBack }) => {
  const post = slug ? getBlogPostBySlug(slug) : undefined;

  if (post) {
    const relatedTools = post.toolIds
      .map((id) => getToolById(id))
      .filter((t): t is NonNullable<typeof t> => Boolean(t));

    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-6">
        <RouteLink
          to={{ view: 'blog' }}
          onNavigate={() => onNavigate({ view: 'blog' })}
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>All posts</span>
        </RouteLink>

        <article className="glass-panel rounded-lg p-6 sm:p-8 space-y-6">
          <header className="space-y-3 border-b border-[var(--border-plate)] pb-5">
            <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[var(--text-muted)]">
              <RouteLink
                to={{ view: 'blog' }}
                onNavigate={() => onNavigate({ view: 'blog' })}
                className="font-semibold uppercase text-[var(--accent)] hover:underline"
              >
                Blog
              </RouteLink>
              <span>·</span>
              <span>{post.date}</span>
              <span>·</span>
              <RouteLink
                to={{ view: 'contact' }}
                onNavigate={() => onNavigate({ view: 'contact' })}
                className="hover:text-[var(--text-primary)] transition"
              >
                By {post.author}
              </RouteLink>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold leading-tight text-[var(--text-primary)]">
              {post.title}
            </h1>
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {post.subtitle}
            </p>
          </header>

          <div className="space-y-6">
            {post.sections.map((section) => (
              <section key={section.heading} className="space-y-2.5">
                <h2 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
                  {section.heading}
                </h2>
                {section.paragraphs.map((p, idx) => (
                  <p key={idx} className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    {p}
                  </p>
                ))}
                {section.bullets && (
                  <ul className="list-disc pl-5 space-y-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {section.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </section>
            ))}
          </div>

          {relatedTools.length > 0 && (
            <nav aria-label="Tools in this post" className="border-t border-[var(--border-plate)] pt-5 space-y-3">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Try it
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {relatedTools.map((tool) => (
                  <RouteLink
                    key={tool.id}
                    to={{ view: 'tool', toolId: tool.id }}
                    onNavigate={() => onOpenTool(tool.id)}
                    className="glass-recessed rounded-md p-3 text-left flex items-center justify-between gap-2.5 hover:border-[var(--accent)] transition group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--surface-plate)] border border-[var(--border-plate)] text-[var(--text-secondary)] group-hover:text-[var(--accent)]">
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                          {tool.name}
                        </div>
                        <div className="truncate text-[11px] text-[var(--text-muted)]">
                          {tool.description}
                        </div>
                      </div>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                  </RouteLink>
                ))}
              </div>
            </nav>
          )}

          {post.sources && post.sources.length > 0 && (
            <section className="border-t border-[var(--border-plate)] pt-5 space-y-2">
              <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                Sources (checked {post.date})
              </h2>
              <ul className="space-y-1">
                {post.sources.map((src) => (
                  <li key={src.url}>
                    <a
                      href={src.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:underline"
                    >
                      <span>{src.label}</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        <div>
          <RouteLink
            to={{ view: 'blog' }}
            onNavigate={() => onNavigate({ view: 'blog' })}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>All posts</span>
          </RouteLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      <div className="glass-panel rounded-lg p-6 sm:p-8 space-y-2">
        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[var(--accent)]">
          <BookOpen className="h-3.5 w-3.5" />
          <span>Jellykit Notes & Guides</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">Blog</h1>
        <p className="max-w-2xl text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          Guides and comparisons from Jellykit: how to work with PDFs, images and files in your
          browser, without uploading them anywhere.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {BLOG_POSTS.map((entry) => (
          <RouteLink
            key={entry.slug}
            to={{ view: 'blog', slug: entry.slug }}
            onNavigate={() => onNavigate({ view: 'blog', slug: entry.slug })}
            className="glass-panel glass-interactive rounded-lg p-5 sm:p-6 text-left flex flex-col justify-between gap-4 group"
          >
            <div className="space-y-2">
              <div className="font-mono text-[11px] text-[var(--text-muted)]">{entry.date}</div>
              <h2 className="text-base font-semibold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)] transition">
                {entry.title}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                {entry.excerpt}
              </p>
            </div>
            <div className="flex items-center justify-between font-mono text-[11px] text-[var(--accent)]">
              <span>READ POST</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </div>
          </RouteLink>
        ))}
      </div>
    </div>
  );
};

/* ---------------- 4. PRIVACY CENTER (/privacy/) ---------------- */
export const PrivacyPage: React.FC<{
  recentCount: number;
  favoritesCount: number;
  trackRecent: boolean;
  keepFileCopies: boolean;
  onOpenSettings: () => void;
  onOpenContact: () => void;
  onEraseLocalData: () => void;
  onBack: () => void;
}> = ({
  recentCount,
  favoritesCount,
  trackRecent,
  keepFileCopies,
  onOpenSettings,
  onOpenContact,
  onEraseLocalData,
  onBack,
}) => {
  const { usedBytes, quotaBytes } = useBrowserStorageStats([recentCount, favoritesCount]);
  const capabilities = useBrowserCapabilities();
  const [erasedNotice, setErasedNotice] = useState(false);

  const handleErase = () => {
    onEraseLocalData();
    setErasedNotice(true);
    setTimeout(() => setErasedNotice(false), 2500);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      {/* Theme-safe Obsidian Hero Header */}
      <div className="rounded-[14px] border border-[var(--edge-strong)] bg-[#181715] p-6 sm:p-8 text-[#f2f0ea] shadow-[var(--sh-lg)] space-y-4">
        <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[#8ea2ff]">
          Privacy Center
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight uppercase text-[#f2f0ea]">
          Your files stay here.
        </h1>
        <p className="max-w-2xl text-sm text-[#d2cec4] leading-relaxed">
          Your files are processed inside this browser. Nothing is uploaded for processing. No
          account is required. What is stored, is stored in this browser, and you can erase it at
          any time.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          {[
            {
              icon: ShieldCheck,
              title: 'Canvas & Blobs for Images',
              desc: 'Photo edits, resizing, format conversion, and compression execute directly in browser memory.',
            },
            {
              icon: Lock,
              title: 'In-Browser PDF, Audio & ZIP',
              desc: 'pdf-lib, JSZip, and Web Audio process document, audio, and archive bytes in local buffers.',
            },
            {
              icon: Cpu,
              title: 'Web Crypto API',
              desc: 'Passwords use crypto.getRandomValues and hashes compute locally with SubtleCrypto.',
            },
            {
              icon: WifiOff,
              title: 'Works Offline',
              desc: 'Once loaded, tools continue running cleanly even without an internet connection.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-md bg-[#23211e] border border-white/15 p-4 space-y-1.5 text-[#f2f0ea]"
            >
              <item.icon className="h-4 w-4 text-[#5fd99a]" />
              <h2 className="text-sm font-semibold text-[#f2f0ea]">{item.title}</h2>
              <p className="text-xs text-[#c8c3b8] leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Detailed Specification Cards */}
      <div className="glass-panel rounded-lg p-6 space-y-6">
        <section className="space-y-2">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            What happens to your files
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Files you open or drop are read directly into local memory (<code>ArrayBuffer</code> or{' '}
            <code>Blob</code>), processed in your browser via JavaScript, WebAssembly, Canvas, Web
            Audio, and Web Workers, and exported straight to your device as local downloads. There
            are no file upload APIs, server-side queues, or third-party processing trackers.
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            What the network is used for
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Network requests fetch the application bundle and self-hosted fonts/styles from the
            static host, plus read-only sponsor card entries from the configured Google Sheets feed
            when sponsors are active. Untrusted markup inside tools is sanitized locally—SVG preview
            strips scripts and external references, and Markdown preview blocks remote images unless
            you explicitly enable them.
          </p>
        </section>

        <section className="space-y-3 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            What is stored on this device
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Stored strictly in this browser profile (local storage &amp; browser storage, never synced):
          </p>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            <li>Favorite and recently used tools ({favoritesCount} starred)</li>
            <li>
              Recent files: name, size, type and timestamp ({recentCount} recorded ·{' '}
              {trackRecent ? 'Enabled' : 'Paused'} in Settings)
            </li>
            <li>
              Copies of recent files, only if you enable “Keep copies” in Settings (currently{' '}
              {keepFileCopies ? 'On' : 'Off'})
            </li>
            <li>Interface preferences such as sidebar state, language, and theme choice</li>
            <li>Projects or workspace drafts you explicitly save locally</li>
          </ul>

          <div className="glass-recessed rounded-md p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs font-semibold text-[var(--text-primary)]">
                {formatBytes(usedBytes)} used of ~{formatBytes(quotaBytes)} available
              </div>
              <div className="text-[11px] text-[var(--text-muted)]">
                Stored in this browser profile only. Not synced.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <RouteLink
                to={{ view: 'settings' }}
                onNavigate={onOpenSettings}
                className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                Open Settings
              </RouteLink>
              <button
                type="button"
                onClick={handleErase}
                className="hw-primary inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-semibold"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{erasedNotice ? 'Local data erased' : 'Erase local data'}</span>
              </button>
            </div>
          </div>
        </section>

        <section className="space-y-2 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Offline
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Assets are cached locally by the browser after your first visit so core utilities can
            continue working offline. Current browser status:{' '}
            <span className="font-mono font-semibold text-[var(--text-primary)]">
              {typeof navigator !== 'undefined' && navigator.onLine ? 'Online' : 'Offline'}
            </span>
            .
          </p>
        </section>

        <section className="space-y-3 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Browser capabilities
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {capabilities.map((cap) => (
              <div
                key={cap.name}
                className="glass-recessed rounded-md p-3 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-primary)]">{cap.name}</div>
                  <div className="text-[11px] text-[var(--text-muted)]">{cap.desc}</div>
                </div>
                <span
                  className={`inline-flex items-center gap-1 shrink-0 font-mono text-[10px] font-semibold uppercase ${
                    cap.supported ? 'text-[var(--led-green)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {cap.supported ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5" />
                  )}
                  <span>{cap.supported ? 'Supported' : 'Not supported'}</span>
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-2 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Limitations
          </h2>
          <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm text-[var(--text-secondary)]">
            <li>Very large videos, high-megapixel images, or giant PDFs are bounded by browser tab RAM.</li>
            <li>Some proprietary formats (e.g., HEIC or DRM/encrypted PDFs) depend on browser codec support.</li>
            <li>JWT signature verification in the browser supports HMAC secrets cleanly without remote keys.</li>
            <li>Client-side PDF compression cannot match specialized desktop server re-encoders on scanned streams.</li>
            <li>Scanned image-only PDFs do not include offline OCR text recognition.</li>
          </ul>
        </section>

        <section className="space-y-2 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Visit counts
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Third-party analytics scripts and ad trackers are not loaded on this site, and cookies
            are never used. Your file inputs, text inputs, and tool results remain strictly on your
            device.
          </p>
        </section>

        <section className="space-y-2 border-t border-[var(--border-plate)] pt-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Support &amp; Questions
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
            Jellykit is free. If it helps you, you can support the project or reach out directly with
            any privacy question:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <a
              href={BUY_ME_A_COFFEE_URL}
              target="_blank"
              rel="noreferrer"
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Buy me a coffee</span>
            </a>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=Jellykit%3A%20privacy%20question`}
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <Mail className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span>{CONTACT_EMAIL}</span>
            </a>
            <RouteLink
              to={{ view: 'contact' }}
              onNavigate={onOpenContact}
              className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Contact page →
            </RouteLink>
          </div>
        </section>
      </div>
    </div>
  );
};

/* ---------------- 5. SETTINGS PAGE (/settings/) ---------------- */
export const SettingsPage: React.FC<{
  themePref: ThemePreference;
  language: string;
  trackRecent: boolean;
  keepFileCopies: boolean;
  sidebarCollapsed: boolean;
  recentCount: number;
  recentToolsCount: number;
  onChangeThemePref: (pref: ThemePreference) => void;
  onChangeLanguage: (code: string) => void;
  onToggleTrackRecent: () => void;
  onClearRecent: () => void;
  onToggleKeepFileCopies: () => void;
  onToggleSidebar: () => void;
  onClearToolHistory: () => void;
  onResetWorkspace: () => void;
  onOpenRecent: () => void;
  onOpenPrivacy: () => void;
  onBack: () => void;
}> = ({
  themePref,
  language,
  trackRecent,
  keepFileCopies,
  sidebarCollapsed,
  recentCount,
  recentToolsCount,
  onChangeThemePref,
  onChangeLanguage,
  onToggleTrackRecent,
  onClearRecent,
  onToggleKeepFileCopies,
  onToggleSidebar,
  onClearToolHistory,
  onResetWorkspace,
  onOpenRecent,
  onOpenPrivacy,
  onBack,
}) => {
  const { t } = useI18n();
  const { usedBytes } = useBrowserStorageStats([
    themePref,
    language,
    trackRecent,
    keepFileCopies,
    sidebarCollapsed,
    recentCount,
    recentToolsCount,
  ]);
  const [erased, setErased] = useState(false);

  const handleEraseAll = () => {
    onResetWorkspace();
    setErased(true);
    setTimeout(() => setErased(false), 2500);
  };

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t('common.back')}</span>
      </button>

      <div className="glass-panel rounded-lg p-6 space-y-6">
        <div className="space-y-1 border-b border-[var(--border-plate)] pb-4">
          <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            {t('settings.title')}
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            {t('settings.subtitle')}
          </p>
        </div>

        {/* 1. THEME */}
        <section className="space-y-3">
          <div>
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
              {t('settings.appearance')}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Light is the default. Dark keeps the same bold borders and colors. System follows your
              device.
            </p>
          </div>
          <div role="radiogroup" aria-label="Theme" className="grid grid-cols-3 gap-3">
            {(
              [
                {
                  id: 'light' as const,
                  label: t('settings.light'),
                  icon: Sun,
                  bgClass: 'bg-[#f4f2ec] text-[#181817] border-black/15',
                  barClass: 'bg-black/10',
                },
                {
                  id: 'dark' as const,
                  label: t('settings.dark'),
                  icon: Moon,
                  bgClass: 'bg-[#181817] text-[#f2f0ea] border-white/15',
                  barClass: 'bg-white/15',
                },
                {
                  id: 'system' as const,
                  label: t('settings.system'),
                  icon: Monitor,
                  bgClass: 'bg-gradient-to-br from-[#f4f2ec] via-[#f4f2ec] to-[#181817] text-[#181817] border-black/15',
                  barClass: 'bg-black/20',
                },
              ]
            ).map((opt) => {
              const selected = themePref === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => onChangeThemePref(opt.id)}
                  className={`rounded-lg p-3 text-left border transition space-y-2.5 ${
                    selected
                      ? 'border-[var(--accent)] ring-1 ring-[var(--accent)] bg-[var(--surface-well)]'
                      : 'glass-recessed hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className={`h-10 rounded border p-1.5 flex flex-col justify-between ${opt.bgClass}`}>
                    <div className="flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#eb5219]" />
                      <span className={`h-1.5 w-8 rounded ${opt.barClass}`} />
                    </div>
                    <div className={`h-2 w-full rounded ${opt.barClass}`} />
                  </div>
                  <div className="flex items-center justify-between font-mono text-[11px] font-semibold">
                    <span className="flex items-center gap-1.5 text-[var(--text-primary)]">
                      <opt.icon className="h-3.5 w-3.5" />
                      <span>{opt.label}</span>
                    </span>
                    {selected && <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Settings List */}
        <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
          {/* 2. RECENT FILES */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Recent files
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Remember the names, sizes and small thumbnails of files you open so they appear on
                the dashboard and in{' '}
                <RouteLink
                  to={{ view: 'recent' }}
                  onNavigate={onOpenRecent}
                  className="text-[var(--accent)] hover:underline"
                >
                  Recent
                </RouteLink>
                .
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <ToggleSwitch
                checked={trackRecent}
                onChange={onToggleTrackRecent}
                label="Remember recent files"
              />
              <button
                type="button"
                disabled={recentCount === 0}
                onClick={onClearRecent}
                className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] disabled:opacity-40"
              >
                Clear
              </button>
            </div>
          </div>

          {/* 3. KEEP COPIES OF RECENT FILES */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Keep copies of recent files
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Store a copy of each recent file (up to 25 MB) in this browser so it reopens in
                one click. Off by default.
              </p>
            </div>
            <ToggleSwitch
              checked={keepFileCopies}
              onChange={onToggleKeepFileCopies}
              label="Keep copies of recent files"
            />
          </div>

          {/* 4. SIDEBAR */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Sidebar
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Collapse the sidebar to icons for more room. You can also toggle it from the sidebar
                itself.
              </p>
            </div>
            <ToggleSwitch
              checked={!sidebarCollapsed}
              onChange={onToggleSidebar}
              onText="Expanded"
              offText="Collapsed"
              label="Sidebar expanded"
            />
          </div>

          {/* 5. RECENTLY USED TOOLS */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Recently used tools
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                The list of tools you opened, used to order search results and the dashboard.
              </p>
            </div>
            <button
              type="button"
              disabled={recentToolsCount === 0}
              onClick={onClearToolHistory}
              className="glass-pill shrink-0 rounded-md px-3.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] disabled:opacity-40"
            >
              Clear tool history
            </button>
          </div>

          {/* 6. LANGUAGE */}
          <div className="flex items-center justify-between gap-4 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                {t('settings.language')}
              </div>
              <div className="text-xs text-[var(--text-muted)]">
                {t('settings.languageDesc')}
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

          {/* 7. LOCAL DATA */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-1">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Local data
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                {formatBytes(usedBytes)} stored by this app in this browser. Includes saved
                projects, favorites, history and preferences.
              </p>
              <RouteLink
                to={{ view: 'privacy' }}
                onNavigate={onOpenPrivacy}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                <span>How your data is handled</span>
                <ArrowRight className="h-3 w-3" />
              </RouteLink>
            </div>
            <button
              type="button"
              onClick={handleEraseAll}
              className="glass-pill shrink-0 rounded-md px-3.5 py-1.5 text-xs font-semibold text-[var(--accent)]"
            >
              {erased ? 'All local data erased' : 'Erase all local data'}
            </button>
          </div>

          {/* 8. SUPPORT JELLYKIT */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4">
            <div className="space-y-0.5">
              <div className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Support Jellykit
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Jellykit is free, with no accounts. If it saves you time, you can buy me a coffee.
              </p>
            </div>
            <a
              href={BUY_ME_A_COFFEE_URL}
              target="_blank"
              rel="noreferrer"
              className="hw-primary shrink-0 inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>Buy me a coffee</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ---------------- 6. CONTACT PAGE (/contact/) ---------------- */
export const ContactPage: React.FC<{
  subject?: 'sponsorship';
  onNavigate: (route: ActiveRoute) => void;
  onBack: () => void;
}> = ({ subject, onNavigate, onBack }) => (
  <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8 space-y-6">
    <button
      type="button"
      onClick={onBack}
      className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
    >
      <ArrowLeft className="h-3.5 w-3.5" />
      <span>Back</span>
    </button>

    {subject === 'sponsorship' && (
      <div className="glass-panel rounded-lg border-2 border-[var(--accent)] p-5 sm:p-6 space-y-3">
        <div className="font-mono text-[10px] font-bold uppercase tracking-wider text-[var(--accent)]">
          Sponsorship & Partnerships
        </div>
        <h2 className="text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
          Partner with Jellykit
        </h2>
        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          Sponsor slots appear cleanly on the Jellykit workbench with zero third-party ad trackers. Reach developers, creators, and teams who value fast, browser-native privacy tools.
        </p>
        <div className="flex flex-wrap gap-2.5 pt-1">
          <a
            href={`mailto:${CONTACT_EMAIL}?subject=Jellykit%3A%20Sponsorship%20%26%20Partnership`}
            className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
          >
            <Mail className="h-3.5 w-3.5" />
            <span>Email sponsorship inquiry</span>
          </a>
        </div>
      </div>
    )}

    <div className="glass-panel rounded-lg p-6 sm:p-8 space-y-5">
      <div className="space-y-2">
        <h1 className="text-2xl sm:text-3xl font-semibold text-[var(--text-primary)]">Contact</h1>
        <p className="text-xs sm:text-sm leading-relaxed text-[var(--text-secondary)]">
          Jellykit is maintained by {CREATOR_NAME} (
          <RouteLink
            to={{ view: 'blog', slug: 'official-jellykit-site' }}
            onNavigate={() => onNavigate({ view: 'blog', slug: 'official-jellykit-site' })}
            className="text-[var(--accent)] hover:underline"
          >
            about Jellykit
          </RouteLink>
          ). The fastest way to reach out is by email.
        </p>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <a
          href={`mailto:${CONTACT_EMAIL}?subject=${subject === 'sponsorship' ? 'Jellykit%3A%20Sponsorship' : 'Jellykit'}`}
          className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
        >
          <Mail className="h-3.5 w-3.5" />
          <span>{CONTACT_EMAIL}</span>
        </a>
        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noreferrer"
          className="glass-pill inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-medium text-[var(--text-primary)]"
        >
          <Coffee className="h-3.5 w-3.5" />
          <span>Buy me a coffee</span>
        </a>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
        {[
          {
            icon: Bug,
            title: 'Report a bug',
            desc: 'Tell me which tool, what you did and what happened. Please don’t attach private files, describe them or send a harmless sample instead.',
            subject: 'Jellykit%3A%20bug%20report',
          },
          {
            icon: Lightbulb,
            title: 'Request a tool',
            desc: 'Missing something you need? Describe the task, and I’ll see if it can run in the browser.',
            subject: 'Jellykit%3A%20tool%20request',
          },
          {
            icon: MessageSquare,
            title: 'Say hi',
            desc: 'Feedback, ideas, or just letting me know Jellykit saved you time, all welcome.',
            subject: 'Jellykit%3A%20feedback',
          },
          {
            icon: Mail,
            title: 'Sponsor Jellykit',
            desc: 'Feature your product or developer tool in Jellykit’s sponsor & partner slots without third-party ad tracking.',
            subject: 'Jellykit%3A%20Sponsorship%20%26%20Partnership',
          },
        ].map((card) => (
          <div
            key={card.title}
            className="glass-recessed rounded-lg p-4 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2">
              <div className="flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                <card.icon className="h-3.5 w-3.5 text-[var(--accent)]" />
                <h2>{card.title}</h2>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">{card.desc}</p>
            </div>
            <a
              href={`mailto:${CONTACT_EMAIL}?subject=${card.subject}`}
              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-[var(--accent)] hover:underline"
            >
              <span>Email me</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </a>
          </div>
        ))}
      </div>

      <div className="border-t border-[var(--border-plate)] pt-4 text-xs text-[var(--text-muted)] flex flex-wrap items-center gap-1.5">
        <span>Jellykit is free. If it helps you, you can</span>
        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-[var(--accent)] hover:underline"
        >
          <Coffee className="h-3 w-3" />
          <span>buy me a coffee</span>
        </a>
        <span>. Read how your files are handled in the</span>
        <RouteLink
          to={{ view: 'privacy' }}
          onNavigate={() => onNavigate({ view: 'privacy' })}
          className="font-medium text-[var(--accent)] hover:underline"
        >
          Privacy Center
        </RouteLink>
        <span>.</span>
      </div>
    </div>
  </div>
);
