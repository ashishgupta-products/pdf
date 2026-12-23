import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Search, ArrowRight, X, Star, Clock, FolderOpen, FileText } from 'lucide-react';
import { CATEGORIES, TOOLS, getCategoryMeta } from '../data/catalog';
import { BLOG_POSTS } from '../data/blogPosts';
import { searchCategories, searchTools } from '../utils/toolSearch';
import { ToolIcon } from './ToolIcons';
import { useI18n } from '../i18n/I18nContext';
import type { ActiveRoute, CategoryId } from '../types/jellykit';

interface SpotlightModalProps {
  open: boolean;
  recentToolIds?: string[];
  favorites?: string[];
  onClose: () => void;
  onSelectTool: (toolId: string) => void;
  onNavigate?: (route: ActiveRoute) => void;
}

const SITE_PAGES: { label: string; keywords: string; route: ActiveRoute }[] = [
  { label: 'Blog & Guides', keywords: 'blog articles guides posts alternatives', route: { view: 'blog' } },
  { label: 'Privacy Center', keywords: 'privacy security local offline capabilities', route: { view: 'privacy' } },
  { label: 'Settings', keywords: 'settings theme dark light system storage', route: { view: 'settings' } },
  { label: 'Contact & Feedback', keywords: 'contact email bug report request ashish feedback', route: { view: 'contact' } },
  { label: 'Recent Files', keywords: 'recent files history opened', route: { view: 'recent' } },
  { label: 'Your Tools (Favorites)', keywords: 'favorites starred pinned tools', route: { view: 'favorites' } },
];

const INITIAL_LIMIT = 60;

export const SpotlightModal: React.FC<SpotlightModalProps> = ({
  open,
  recentToolIds = [],
  favorites = [],
  onClose,
  onSelectTool,
  onNavigate,
}) => {
  const { t, tCat } = useI18n();
  const [query, setQuery] = useState('');
  const [onlyLive, setOnlyLive] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | 'all'>('all');
  const [showAll, setShowAll] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setCategoryFilter('all');
      setShowAll(false);
      setActiveIndex(0);
      setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onWinKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onWinKeyDown);
    return () => window.removeEventListener('keydown', onWinKeyDown);
  }, [open, onClose]);

  const matchedTools = useMemo(
    () =>
      searchTools({
        query,
        onlyLive,
        category: categoryFilter,
        recentToolIds,
        favorites,
      }),
    [query, onlyLive, categoryFilter, recentToolIds, favorites]
  );

  const visibleResults = useMemo(
    () => (showAll ? matchedTools : matchedTools.slice(0, INITIAL_LIMIT)),
    [matchedTools, showAll]
  );

  const matchingCategories = useMemo(
    () => (categoryFilter === 'all' ? searchCategories(query) : []),
    [query, categoryFilter]
  );

  const matchingPages = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || categoryFilter !== 'all') return [];
    const tokens = q.split(/\s+/).filter(Boolean);
    const pageMatches = SITE_PAGES.filter((p) => {
      const hay = `${p.label} ${p.keywords}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    });
    const blogMatches = BLOG_POSTS.filter((post) => {
      const hay = `${post.title} ${post.excerpt} ${post.slug}`.toLowerCase();
      return tokens.every((t) => hay.includes(t));
    })
      .slice(0, 2)
      .map((post) => ({
        label: `Blog: ${post.title}`,
        route: { view: 'blog' as const, slug: post.slug },
      }));
    return [...pageMatches.map((p) => ({ label: p.label, route: p.route })), ...blogMatches].slice(
      0,
      4
    );
  }, [query, categoryFilter]);

  useEffect(() => {
    setActiveIndex(0);
    setShowAll(false);
  }, [query, onlyLive, categoryFilter]);

  useEffect(() => {
    const el = itemRefs.current[activeIndex];
    if (el) {
      el.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  if (!open) return null;

  const recentSet = new Set(recentToolIds.slice(0, 8));
  const favSet = new Set(favorites);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((i) =>
        visibleResults.length === 0 ? 0 : Math.min(i + 1, visibleResults.length - 1)
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Enter' && visibleResults[activeIndex]) {
      e.preventDefault();
      onSelectTool(visibleResults[activeIndex].id);
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Search all tools"
      className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[10vh] px-4"
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/45" />

      <div
        onKeyDown={handleKeyDown}
        className="glass-elevated relative z-10 w-full max-w-2xl rounded-lg overflow-hidden"
      >
        {/* Search Input Row */}
        <div className="flex items-center gap-2.5 border-b border-[var(--border-plate)] px-4 py-3">
          <Search className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <input
            ref={inputRef}
            id="spotlight-search"
            name="spotlight-search"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('common.searchToolsPlaceholder', { count: TOOLS.length })}
            className="w-full bg-transparent text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              aria-label="Clear query"
              className="rounded px-1.5 py-0.5 font-mono text-[10px] uppercase text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              {t('common.clear')}
            </button>
          )}
          <button
            type="button"
            onClick={() => setOnlyLive((v) => !v)}
            className={`shrink-0 rounded px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wide transition ${
              onlyLive
                ? 'hw-primary'
                : 'glass-pill text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t('common.live')}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Category Filter Strip */}
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-plate)] px-3 py-2 bg-[var(--surface-chrome)]">
          <button
            type="button"
            onClick={() => setCategoryFilter('all')}
            className={`shrink-0 rounded px-2 py-1 font-mono text-[10px] uppercase transition ${
              categoryFilter === 'all'
                ? 'hw-primary'
                : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t('common.all')} ({TOOLS.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryFilter(cat.id)}
              className={`shrink-0 rounded px-2 py-1 font-mono text-[10px] uppercase transition ${
                categoryFilter === cat.id
                  ? 'hw-primary'
                  : 'glass-pill text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {tCat(cat.id, cat.shortName)}
            </button>
          ))}
        </div>

        {/* Quick Category / Page Jumps when query matches */}
        {onNavigate && (matchingCategories.length > 0 || matchingPages.length > 0) && (
          <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--border-plate)] px-3 py-2 bg-[var(--surface-well)]">
            {matchingCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onNavigate({ view: 'category', categoryId: cat.id });
                  onClose();
                }}
                className="glass-pill inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <FolderOpen className="h-3 w-3 text-[var(--accent)]" />
                <span>{cat.name}</span>
              </button>
            ))}
            {matchingPages.map((pg, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onNavigate(pg.route);
                  onClose();
                }}
                className="glass-pill inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <FileText className="h-3 w-3 text-[var(--text-muted)]" />
                <span className="truncate max-w-[220px]">{pg.label}</span>
              </button>
            ))}
          </div>
        )}

        {/* Tool Results List */}
        <div className="max-h-[52vh] overflow-y-auto p-1.5 space-y-0.5">
          {!query.trim() && categoryFilter === 'all' && recentToolIds.length > 0 && (
            <div className="px-2.5 pt-1 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Recently used &amp; quick tools
            </div>
          )}

          {visibleResults.length === 0 ? (
            <div className="py-10 text-center space-y-2">
              <div className="font-mono text-xs text-[var(--text-muted)]">
                NO MATCHES FOR &ldquo;{query.toUpperCase()}&rdquo;
              </div>
              {categoryFilter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setCategoryFilter('all')}
                  className="font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
                >
                  Search across all categories →
                </button>
              )}
            </div>
          ) : (
            <>
              {visibleResults.map((tool, idx) => {
                const cat = getCategoryMeta(tool.category);
                const isSelected = idx === activeIndex;
                const isRecent = recentSet.has(tool.id);
                const isFav = favSet.has(tool.id);
                return (
                  <button
                    key={tool.id}
                    data-cat={tool.category}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onSelectTool(tool.id);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left transition ${
                      isSelected
                        ? 'bg-[var(--cat-tint)] border border-[var(--cat-border)]'
                        : 'border border-transparent hover:bg-black/4 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded transition ${
                          isSelected
                            ? 'cat-badge'
                            : 'bg-[var(--cat-tint)] border border-[var(--cat-border)] text-[var(--text-primary)]'
                        }`}
                      >
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] font-semibold text-[var(--text-primary)]">
                            {tool.name}
                          </span>
                          {isFav && (
                            <Star className="h-3 w-3 shrink-0 fill-[var(--accent)] text-[var(--accent)]" />
                          )}
                          {isRecent && !query.trim() && (
                            <Clock className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                          )}
                        </div>
                        <p className="truncate text-xs text-[var(--text-muted)]">
                          {tool.description}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {tool.inputTag && (
                        <span className="hidden md:inline rounded bg-[var(--surface-well)] border border-[var(--border-plate)] px-1.5 py-0.5 font-mono text-[9px] uppercase text-[var(--text-muted)]">
                          {tool.inputTag}
                        </span>
                      )}
                      <span className="hidden sm:inline font-mono text-[10px] uppercase text-[var(--text-muted)]">
                        {cat.shortName}
                      </span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 ${
                          isSelected ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}

              {!showAll && matchedTools.length > INITIAL_LIMIT && (
                <div className="pt-1.5 pb-1 text-center">
                  <button
                    type="button"
                    onClick={() => setShowAll(true)}
                    className="glass-pill rounded-md px-4 py-1.5 font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
                  >
                    Show all {matchedTools.length} matches ({matchedTools.length - INITIAL_LIMIT} more)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Status */}
        <div className="flex items-center justify-between border-t border-[var(--border-plate)] bg-[var(--surface-chrome)] px-4 py-2 font-mono text-[10px] text-[var(--text-muted)]">
          <div className="flex items-center gap-3">
            <span>↑↓ SELECT</span>
            <span>↵ LAUNCH</span>
            <span>ESC CLOSE</span>
            <span className="hidden sm:inline">/ SEARCH</span>
          </div>
          <span>
            {visibleResults.length} OF {matchedTools.length} · {TOOLS.length} TOOLS
          </span>
        </div>
      </div>
    </div>
  );
};
