import React, { useState, useMemo } from 'react';
import { ArrowLeft, Search, Star, ArrowRight } from 'lucide-react';
import { TOOLS, getCategoryMeta } from '../data/catalog';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import type { CategoryId } from '../types/jellykit';

interface CategoryViewProps {
  categoryId: CategoryId;
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
  onOpenTool: (toolId: string) => void;
  onBack: () => void;
}

type SortMode = 'recommended' | 'popular' | 'az';
type FormatFilter =
  | 'all'
  | 'PDF'
  | 'Image'
  | 'SVG'
  | 'CSV'
  | 'JSON'
  | 'YAML'
  | 'Text'
  | 'Markdown'
  | 'HTML';

export const CategoryView: React.FC<CategoryViewProps> = ({
  categoryId,
  favorites,
  onToggleFavorite,
  onOpenTool,
  onBack,
}) => {
  const [filter, setFilter] = useState('');
  const [onlyInteractive, setOnlyInteractive] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>('recommended');
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');

  const meta = getCategoryMeta(categoryId);
  const categoryTools = useMemo(() => {
    const base = TOOLS.filter((t) => t.category === categoryId);
    if (categoryId === 'images') {
      const bridgeIds = new Set(['images-to-pdf', 'pdf-to-images', 'pdf-extract-images']);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'data') {
      const bridgeIds = new Set(['json-formatter']);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    return base;
  }, [categoryId]);

  const featuredTools = categoryTools.filter((t) => t.featured);
  const popularTools = categoryTools.filter((t) => t.popular);
  const availableFormats = (
    ['Image', 'SVG', 'PDF', 'CSV', 'JSON', 'YAML', 'Text', 'Markdown', 'HTML'] as const
  ).filter((fmt) => categoryTools.some((t) => t.inputTag === fmt));

  const tools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const list = categoryTools.filter((t) => {
      if (onlyInteractive && !t.implemented) return false;
      if (formatFilter !== 'all' && t.inputTag !== formatFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });

    if (sortMode === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'popular') {
      return [...list].sort((a, b) => {
        const scoreA = (a.popular ? 2 : 0) + (a.featured ? 1 : 0);
        const scoreB = (b.popular ? 2 : 0) + (b.featured ? 1 : 0);
        return scoreB - scoreA;
      });
    }
    return list;
  }, [categoryTools, onlyInteractive, formatFilter, filter, sortMode]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Back</span>
      </button>

      {/* Category Header */}
      <div className="glass-panel rounded-lg p-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)]">
            <CategoryIcon categoryId={meta.id} className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-baseline gap-2.5">
              <h1 className="text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
                {meta.name}
              </h1>
              <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
                [{categoryTools.filter((t) => t.implemented).length} live · {meta.count} total]
              </span>
            </div>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-secondary)] max-w-2xl">
              {meta.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="glass-recessed flex items-center gap-2 rounded-md px-3 py-1.5">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <input
              id="category-filter"
              name="category-filter"
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={`Filter ${categoryTools.length} tools...`}
              className="w-40 bg-transparent text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setOnlyInteractive((v) => !v)}
            className={`rounded-md px-3 py-1.5 font-mono text-[11px] font-semibold uppercase transition ${
              onlyInteractive
                ? 'hw-primary'
                : 'glass-pill text-[var(--text-secondary)]'
            }`}
          >
            Live
          </button>
        </div>
      </div>

      {/* Featured */}
      {!filter.trim() && formatFilter === 'all' && featuredTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Featured
          </h2>
          <div
            className={`grid grid-cols-1 gap-3 ${
              featuredTools.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
            }`}
          >
            {featuredTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="glass-panel glass-interactive rounded-lg p-4 text-left flex flex-col justify-between gap-3 group"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--accent)]">
                      <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                    </span>
                    <span className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                      {tool.name}
                    </span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
                </div>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  {tool.description}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Popular */}
      {!filter.trim() && formatFilter === 'all' && popularTools.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)]">
            Popular
          </h2>
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
              popularTools.length <= 2 ? 'lg:grid-cols-2' : 'lg:grid-cols-5'
            }`}
          >
            {popularTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenTool(tool.id)}
                className="glass-pill rounded-md p-3.5 text-left flex items-start gap-2.5 group"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)] group-hover:text-[var(--accent)]">
                  <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] leading-tight">
                    {tool.name}
                  </div>
                  <p className="line-clamp-2 text-[11px] text-[var(--text-muted)]">
                    {tool.description}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Sort & Input Format Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-plate)] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] mr-2">
            All {meta.shortName} tools ({tools.length})
          </span>
          {availableFormats.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setFormatFilter('all')}
                className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase ${
                  formatFilter === 'all'
                    ? 'hw-primary'
                    : 'glass-pill text-[var(--text-secondary)]'
                }`}
              >
                All
              </button>
              {availableFormats.map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormatFilter(fmt)}
                  className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase ${
                    formatFilter === fmt
                      ? 'hw-primary'
                      : 'glass-pill text-[var(--text-secondary)]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'recommended', label: 'Recommended' },
              { id: 'popular', label: 'Popular' },
              { id: 'az', label: 'A–Z' },
            ] as const
          ).map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSortMode(s.id)}
              className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase ${
                sortMode === s.id
                  ? 'bg-[var(--surface-well)] border border-[var(--border-strong)] font-semibold text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Grid with Relevant Icons */}
      {tools.length === 0 ? (
        <div className="glass-panel rounded-lg p-10 text-center font-mono text-xs text-[var(--text-muted)]">
          NO TOOLS MATCHED IN {meta.name.toUpperCase()}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tools.map((tool) => {
            const isFav = favorites.includes(tool.id);
            return (
              <div
                key={tool.id}
                onClick={() => onOpenTool(tool.id)}
                className="glass-panel glass-interactive rounded-lg p-4 cursor-pointer flex flex-col justify-between gap-3 group"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-[var(--surface-well)] border border-[var(--border-plate)] text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition">
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                      </span>
                      <h3 className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] transition leading-tight">
                        {tool.name}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(tool.id);
                      }}
                      aria-label={`Favorite ${tool.name}`}
                      className="shrink-0 rounded p-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition"
                    >
                      <Star
                        className={`h-3.5 w-3.5 ${
                          isFav ? 'fill-[var(--accent)] text-[var(--accent)]' : ''
                        }`}
                      />
                    </button>
                  </div>
                  <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                    {tool.description}
                  </p>
                </div>

                <div className="flex items-center justify-between font-mono text-[10px] uppercase text-[var(--text-muted)]">
                  <span>{tool.implemented ? '● READY LOCAL' : '○ CATALOG'}</span>
                  {tool.inputTag && (
                    <span className="rounded bg-[var(--surface-well)] border border-[var(--border-plate)] px-1.5 py-0.5">
                      {tool.inputTag}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
