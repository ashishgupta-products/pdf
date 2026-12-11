import React from 'react';
import {
  ArrowRight,
  Coffee,
  Star,
  Clock,
  ShieldCheck,
  WifiOff,
  Lock,
  Cpu,
  Trash2,
} from 'lucide-react';
import { CATEGORIES, TOOLS, formatBytes, getCategoryMeta } from '../data/catalog';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import { UniversalDrop } from './UniversalDrop';
import type {
  ActiveRoute,
  CategoryId,
  DroppedPayload,
  RecentFileEntry,
} from '../types/jellykit';

interface DashboardViewProps {
  favorites: string[];
  recentFiles: RecentFileEntry[];
  onToggleFavorite: (toolId: string) => void;
  onClearRecent: () => void;
  onOpenTool: (toolId: string, payload?: DroppedPayload) => void;
  onNavigate: (route: ActiveRoute) => void;
}

const SHOWCASE_ORDER: { num: string; id: CategoryId }[] = [
  { num: '01', id: 'images' },
  { num: '02', id: 'pdf' },
  { num: '03', id: 'data' },
  { num: '04', id: 'developer' },
  { num: '05', id: 'text' },
  { num: '06', id: 'design' },
  { num: '07', id: 'files' },
  { num: '08', id: 'utilities' },
  { num: '09', id: 'business' },
  { num: '10', id: 'social' },
  { num: '11', id: 'media' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  favorites,
  recentFiles,
  onToggleFavorite,
  onClearRecent,
  onOpenTool,
  onNavigate,
}) => {
  const quickActions = TOOLS.filter((t) => t.quickAction);
  const mostUsed = TOOLS.filter((t) => t.mostUsedRank !== undefined).sort(
    (a, b) => (a.mostUsedRank ?? 99) - (b.mostUsedRank ?? 99)
  );
  const directoryCategories = CATEGORIES.filter((c) => c.showInDirectory);
  const favoriteTools = TOOLS.filter((t) => favorites.includes(t.id));
  const securityTools = TOOLS.filter((t) => t.category === 'security');

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* HERO CHASSIS: Left hardware spec + Right Drop Bay */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 glass-panel rounded-lg p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                <span className="inline-block h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span className="uppercase tracking-wider text-[var(--text-secondary)] font-semibold">
                  Jellykit · Browser Workbench
                </span>
                <span>/</span>
                <span>3,000,000+ users</span>
              </div>
              <div className="hidden sm:block h-5 w-16 hw-grille opacity-70" aria-hidden="true" />
            </div>

            <h1 className="text-3xl sm:text-[40px] font-semibold leading-[1.08] tracking-tight text-[var(--text-primary)]">
              Everything you need.
              <span className="block text-[var(--text-secondary)]">
                Right in your browser.
              </span>
            </h1>

            <p className="max-w-lg text-[14px] leading-relaxed text-[var(--text-secondary)]">
              Images, PDFs, data, code, and files — processed directly on your device. No
              sign-up, no install, zero server uploads.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onOpenTool('photo-editor')}
              className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
            >
              <span>Open Photo Editor</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <a
              href="https://buymeacoffee.com/abhinavxj"
              target="_blank"
              rel="noreferrer"
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-primary)]"
            >
              <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Buy me a coffee</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'contact' })}
              className="glass-pill rounded-md px-3.5 py-2 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Contact
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <UniversalDrop onDetectAndLaunch={(toolId, payload) => onOpenTool(toolId, payload)} />
        </div>
      </section>

      {/* QUICK ACTIONS: Tactile Keycap Grid */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between border-b border-[var(--border-plate)] pb-2">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Quick actions
          </h2>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">12 PRESETS</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {quickActions.map((tool) => {
            const cat = getCategoryMeta(tool.category);
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="glass-pill rounded-md px-3.5 py-3 text-left flex items-center gap-3 min-w-0 group"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition">
                  <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-[13px] font-semibold text-[var(--text-primary)] leading-tight">
                    {tool.name}
                  </div>
                  <div className="font-mono text-[10px] uppercase text-[var(--text-muted)] mt-0.5">
                    {cat.shortName}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* WORKSPACE BAYS */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--text-muted)]" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Recent files
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {recentFiles.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="inline-flex items-center gap-1 text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Clear</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate({ view: 'recent' })}
                className="font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                ALL →
              </button>
            </div>
          </div>

          {recentFiles.length === 0 ? (
            <div className="glass-recessed rounded-md p-5 text-center space-y-1">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                No recent files recorded
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Files loaded into any module appear here and stay strictly on this device.
              </p>
            </div>
          ) : (
            <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
              {recentFiles.slice(0, 4).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => onOpenTool(entry.toolId)}
                  className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-black/5 dark:hover:bg-white/5 transition"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {entry.name}
                    </div>
                    <div className="font-mono text-[11px] text-[var(--text-muted)]">
                      {entry.toolName} · {formatBytes(entry.size)}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-lg p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-[var(--text-muted)]" />
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
                Your tools
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'favorites' })}
              className="font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
            >
              MANAGE →
            </button>
          </div>

          {favoriteTools.length === 0 ? (
            <div className="glass-recessed rounded-md p-5 text-center space-y-1">
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                No starred modules
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                Star any tool to pin it to this bay. Saved locally in browser storage.
              </p>
            </div>
          ) : (
            <div className="glass-recessed rounded-md overflow-hidden hairline-divide">
              {favoriteTools.slice(0, 4).map((tool) => {
                const cat = getCategoryMeta(tool.category);
                return (
                  <div
                    key={tool.id}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenTool(tool.id)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-left hover:opacity-80 transition"
                    >
                      <CategoryIcon
                        categoryId={tool.category}
                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]"
                      />
                      <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                        {tool.name}
                      </span>
                      <span className="font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        · {cat.shortName}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tool.id)}
                      aria-label={`Remove ${tool.name} from favorites`}
                      className="text-[var(--accent)] hover:opacity-75 transition p-1"
                    >
                      <Star className="h-3.5 w-3.5 fill-[var(--accent)]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* MOST USED: Technical Index Plate */}
      <section className="glass-panel rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[var(--border-plate)] pb-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Most used
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Hand-picked daily tools — zero usage telemetry.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6">
          {mostUsed.map((tool, index) => {
            const cat = getCategoryMeta(tool.category);
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="flex items-center justify-between gap-2 border-b border-[var(--hairline)] py-2.5 text-left hover:bg-black/4 dark:hover:bg-white/4 px-2 -mx-2 rounded transition group min-w-0"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--accent)] w-5 shrink-0">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[13px] font-medium text-[var(--text-primary)] group-hover:underline">
                    {tool.name}
                  </span>
                </div>
                <span className="shrink-0 font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  {cat.shortName}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* BROWSE 547 TOOLS */}
      <section className="space-y-3.5">
        <div className="flex items-baseline justify-between border-b border-[var(--border-plate)] pb-2">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Browse {TOOLS.length} tools
          </h2>
          <span className="font-mono text-[11px] text-[var(--text-muted)]">12 CATEGORIES</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {directoryCategories.map((cat) => (
            <button
              key={cat.id}
              data-cat={cat.id}
              type="button"
              onClick={() => onNavigate({ view: 'category', categoryId: cat.id })}
              className="glass-panel glass-interactive rounded-lg p-3.5 text-left space-y-2.5 group hover:border-[var(--cat-border)]"
            >
              <div className="flex items-center justify-between">
                <span className="cat-badge flex h-8 w-8 items-center justify-center rounded">
                  <CategoryIcon categoryId={cat.id} className="h-4 w-4" />
                </span>
                <span className="font-mono text-[11px] font-semibold tabular-nums text-[var(--text-muted)]">
                  {cat.count}
                </span>
              </div>
              <div>
                <div className="text-[13px] font-semibold text-[var(--text-primary)]">
                  {cat.shortName}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--text-muted)]">
                  {cat.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* NUMBERED CATEGORY SHOWCASES 01-11 */}
      <section className="space-y-7">
        {SHOWCASE_ORDER.map(({ num, id }) => {
          const cat = getCategoryMeta(id);
          const catTools = TOOLS.filter((t) => t.category === id);
          if (catTools.length === 0) return null;

          return (
            <div key={id} data-cat={id} className="space-y-3">
              <div className="flex items-center justify-between gap-3 border-b border-[var(--border-plate)] pb-2">
                <div className="flex items-baseline gap-2.5">
                  <span className="cat-badge rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums">
                    {num}
                  </span>
                  <h2 className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
                    {cat.name}
                  </h2>
                  <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                    [{cat.count}]
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', categoryId: id })}
                  className="font-mono text-[11px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition shrink-0"
                >
                  ALL {cat.shortName.toUpperCase()} →
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {catTools.slice(0, 4).map((tool) => {
                  const isFav = favorites.includes(tool.id);
                  return (
                    <div
                      key={tool.id}
                      onClick={() => onOpenTool(tool.id)}
                      className="glass-panel glass-interactive rounded-lg p-4 cursor-pointer flex flex-col justify-between gap-2.5 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--cat-tint)] border border-[var(--cat-border)] text-[var(--text-primary)] group-hover:bg-[var(--cat)] group-hover:text-[#111110] transition">
                            <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                          </span>
                          <span className="text-[13px] font-semibold text-[var(--text-primary)] group-hover:underline transition">
                            {tool.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(tool.id);
                          }}
                          aria-label={`Favorite ${tool.name}`}
                          className="shrink-0 p-0.5 text-[var(--text-muted)] hover:text-[var(--accent)] transition"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${
                              isFav ? 'fill-[var(--accent)] text-[var(--accent)]' : ''
                            }`}
                          />
                        </button>
                      </div>
                      <p className="line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {tool.description}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </section>

      {/* SECTION 12: PRIVACY HARDWARE UNIT */}
      <section className="glass-obsidian rounded-lg p-6 sm:p-8 text-[#f2f0ea]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5 font-mono text-xs text-white/60">
                <span className="text-[var(--accent)] font-semibold">12</span>
                <span>/</span>
                <span>PRIVACY SPEC</span>
              </div>
              <div className="h-4 w-16 hw-grille opacity-60" aria-hidden="true" />
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-semibold tracking-tight text-white">
                Your files are processed locally.
              </h2>
              <p className="max-w-xl text-sm text-white/70 leading-relaxed">
                Whether compressing photos, merging PDFs, or decoding tokens, all computation
                stays inside your browser tab.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                { icon: ShieldCheck, label: 'No uploads' },
                { icon: Lock, label: 'No account' },
                { icon: Cpu, label: 'No cloud AI' },
                { icon: WifiOff, label: 'Works offline' },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-md bg-[#111110] border border-white/10 px-3 py-2 flex items-center gap-2 whitespace-nowrap"
                >
                  <item.icon className="h-3.5 w-3.5 text-[#38b86d] shrink-0" />
                  <span className="font-mono text-[11px] font-medium text-white/90">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>

            <div>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'privacy' })}
                className="hw-primary inline-flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold"
              >
                <span>How it works</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-md bg-[#111110] border border-white/10 p-4 space-y-2.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className="font-semibold text-white/85 uppercase">Privacy tools · 36</span>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'category', categoryId: 'security' })}
                className="text-[var(--accent)] hover:underline"
              >
                ALL →
              </button>
            </div>
            <div className="divide-y divide-white/8">
              {securityTools.slice(0, 6).map((tool) => (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onOpenTool(tool.id)}
                  className="flex w-full items-center justify-between py-2 text-left hover:opacity-85 transition"
                >
                  <span className="truncate text-xs text-white/90">{tool.name}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 text-white/45" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="glass-panel rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-sm font-semibold text-[var(--text-primary)]">
              Jellykit. Nothing leaves your device.
            </div>
            <div className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
              LOCAL WORKBENCH · ZERO UPLOADS · ZERO TELEMETRY
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href="https://buymeacoffee.com/abhinavxj"
              target="_blank"
              rel="noreferrer"
              className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-primary)]"
            >
              <Coffee className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Buy me a coffee</span>
            </a>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'blog' })}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Blog
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'privacy' })}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Privacy
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'contact' })}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Contact
            </button>
            <button
              type="button"
              onClick={() => onNavigate({ view: 'settings' })}
              className="glass-pill rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Settings
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--border-plate)]">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate({ view: 'category', categoryId: cat.id })}
              className="rounded px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/6 hover:text-[var(--text-primary)] transition"
            >
              {cat.shortName}
            </button>
          ))}
        </div>
      </footer>
    </div>
  );
};
