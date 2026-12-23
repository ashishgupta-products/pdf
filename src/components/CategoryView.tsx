import React, { useState, useMemo } from 'react';
import { ArrowLeft, Search, Star, ArrowRight } from 'lucide-react';
import { CATEGORIES, TOOLS, getCategoryMeta } from '../data/catalog';
import { matchesToolTokens, scoreToolMatch } from '../utils/toolSearch';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import { RouteLink } from './RouteLink';
import { useI18n } from '../i18n/I18nContext';
import type { CategoryId } from '../types/jellykit';

interface CategoryViewProps {
  categoryId: CategoryId;
  favorites: string[];
  onToggleFavorite: (toolId: string) => void;
  onOpenTool: (toolId: string) => void;
  onNavigateCategory?: (categoryId: CategoryId) => void;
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
  | 'HTML'
  | 'SQL'
  | 'XML'
  | 'Font'
  | 'ZIP archive'
  | 'Audio'
  | 'Video'
  | '__other__';

export const CategoryView: React.FC<CategoryViewProps> = ({
  categoryId,
  favorites,
  onToggleFavorite,
  onOpenTool,
  onNavigateCategory,
  onBack,
}) => {
  const { t, tCat } = useI18n();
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
    if (categoryId === 'developer') {
      const bridgeIds = new Set([
        'json-studio',
        'json-validator',
        'json-viewer',
        'json-minifier',
        'json-sort-keys',
        'json-flatten',
        'json-unflatten',
        'json-escape',
        'json-unescape',
        'json-path',
        'json-to-typescript',
        'json-schema',
        'json-diff',
        'yaml-json',
        'csv-to-sql',
        'json-to-sql',
        'mock-data-generator',
        'mock-csv',
        'favicon-generator',
        'app-icon-generator',
        'sprite-sheet-generator',
        'placeholder-image',
        'image-to-base64',
        'html-to-pdf',
        'color-picker',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'text') {
      const bridgeIds = new Set([
        'latex-editor',
        'camel-case',
        'pascal-case',
        'snake-case',
        'kebab-case',
        'slug-generator',
        'whitespace-visualizer',
        'constant-case',
        'dot-case',
        'path-case',
        'lowercase',
        'uppercase',
        'title-case',
        'sentence-case',
        'image-to-ascii',
        'pdf-to-text',
        'txt-to-pdf',
        'markdown-to-pdf',
        'unicode-inspector',
        'text-redactor',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'design') {
      const bridgeIds = new Set([
        'svg-to-png',
        'color-blindness-simulator',
        'background-generator',
        'mesh-gradient-generator',
        'pattern-generator',
        'noise-texture-generator',
        'css-pattern-generator',
        'color-extractor',
        'image-palette',
        'favicon-generator',
        'text-favicon',
        'sprite-sheet-generator',
        'placeholder-image',
        'contrast-checker',
        'clamp-generator',
        'px-to-rem',
        'viewport-calculator',
        'grid-calculator',
        'golden-ratio',
        'css-formatter',
        'css-playground',
        'code-to-image',
        'lorem-ipsum',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'files') {
      const bridgeIds = new Set([
        'batch-images',
        'contact-sheet',
        'hex-viewer',
        'mime-lookup',
        'file-hash',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'utilities') {
      const bridgeIds = new Set([
        'unix-timestamp',
        'aspect-ratio',
        'dpi-calculator',
        'number-base-converter',
        'statistics-calculator',
        'timestamp-converter',
        'px-to-rem',
        'viewport-calculator',
        'grid-calculator',
        'golden-ratio',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'business') {
      const bridgeIds = new Set([
        'salary-calculator',
        'roi-calculator',
        'freelance-rate-calculator',
        'signature-extractor',
        'utm-builder',
        'simple-interest',
        'vat-calculator',
        'mortgage-calculator',
        'qr-generator',
        'vcard-qr',
        'barcode-generator',
        'amount-in-words',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'social') {
      const bridgeIds = new Set([
        'og-image-maker',
        'meme-generator',
        'add-caption',
        'url-cleaner',
        'utm-builder',
        'code-to-image',
        'extract-hashtags',
        'extract-mentions',
        'fancy-text-generator',
        'bold-text-generator',
        'italic-text-generator',
        'cursive-text-generator',
        'strikethrough-text',
        'upside-down-text',
        'small-caps-text',
        'bubble-text',
        'qr-generator',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'security') {
      const bridgeIds = new Set([
        'random-string',
        'secret-generator',
        'file-hash',
        'encrypt-file',
        'decrypt-file',
        'encrypt-text',
        'decrypt-text',
        'totp-generator',
        'key-pair-generator',
        'ssh-key-generator',
        'rsa-key-generator',
        'image-metadata',
        'remove-metadata',
        'image-redact',
        'remove-pdf-metadata',
        'redact-pdf',
        'pdf-unlock',
        'pdf-protect',
        'pdf-change-password',
        'pdf-restrict',
        'jwt-decoder',
        'base64',
        'hash-generator',
        'uuid-generator',
        'url-cleaner',
        'jwt-generator',
        'file-inspector',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    if (categoryId === 'media') {
      const bridgeIds = new Set([
        'tone-generator',
        'noise-generator',
        'metronome',
        'gif-maker',
        'gif-frames',
        'webcam-photo',
      ]);
      const bridges = TOOLS.filter((t) => bridgeIds.has(t.id));
      return [...base, ...bridges];
    }
    return base;
  }, [categoryId]);

  const featuredTools =
    categoryId === 'developer'
      ? categoryTools.filter((t) => ['regex-tester', 'diff-checker', 'jwt-decoder'].includes(t.id))
      : categoryId === 'text'
        ? categoryTools.filter((t) => ['markdown-editor', 'latex-editor', 'text-cleaner'].includes(t.id))
        : categoryId === 'design'
          ? categoryTools.filter((t) => ['color-picker', 'gradient-generator', 'svg-tools'].includes(t.id))
          : categoryId === 'files'
            ? categoryTools.filter((t) => ['file-inspector', 'zip-extractor'].includes(t.id))
            : categoryId === 'utilities'
              ? categoryTools.filter((t) => ['scientific-calculator-pro', 'unit-converter', 'compound-interest'].includes(t.id))
              : categoryId === 'business'
                ? categoryTools.filter((t) => ['invoice-generator', 'receipt-generator', 'quote-generator'].includes(t.id))
                : categoryId === 'social'
                  ? categoryTools.filter((t) => ['social-image-maker', 'social-char-counter', 'caption-formatter'].includes(t.id))
                  : categoryId === 'security'
                    ? categoryTools.filter((t) => ['password-generator', 'text-redactor'].includes(t.id))
                    : categoryTools.filter((t) => t.featured);
  const popularTools =
    categoryId === 'text'
      ? categoryTools.filter((t) => ['word-counter', 'case-converter'].includes(t.id))
      : categoryId === 'design'
        ? categoryTools.filter((t) => ['contrast-checker'].includes(t.id))
        : categoryId === 'files'
          ? []
          : categoryId === 'utilities'
            ? categoryTools.filter((t) => ['timestamp-converter'].includes(t.id))
            : categoryId === 'business'
              ? categoryTools.filter((t) => ['profit-margin', 'roi-calculator', 'utm-builder', 'vat-calculator'].includes(t.id))
              : categoryId === 'social'
                ? categoryTools.filter((t) => ['url-cleaner', 'caption-formatter', 'hashtag-formatter', 'og-image-maker'].includes(t.id))
                : categoryId === 'security'
                  ? categoryTools.filter((t) =>
                      ['pdf-unlock', 'file-inspector', 'jwt-decoder', 'uuid-generator', 'remove-metadata', 'url-cleaner', 'base64', 'hash-generator'].includes(t.id)
                    )
                  : categoryId === 'media'
                    ? categoryTools.filter((t) => ['video-trim'].includes(t.id))
                    : categoryTools.filter((t) => t.popular);
  const availableFormats = (
    ['Audio', 'Video', 'Text', 'JSON', 'HTML', 'Image', 'SQL', 'CSV', 'YAML', 'XML', 'SVG', 'PDF', 'Markdown', 'Font', 'ZIP archive'] as const
  ).filter((fmt) => categoryTools.some((t) => t.inputTag === fmt));
  const otherCount = useMemo(() => categoryTools.filter((t) => !t.inputTag).length, [categoryTools]);

  const tools = useMemo(() => {
    const q = filter.trim().toLowerCase();
    const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
    const list = categoryTools.filter((t) => {
      if (onlyInteractive && !t.implemented) return false;
      if (formatFilter === '__other__') {
        if (t.inputTag) return false;
      } else if (formatFilter !== 'all' && t.inputTag !== formatFilter) {
        return false;
      }
      return matchesToolTokens(t, tokens);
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
    if (tokens.length > 0) {
      const favSet = new Set(favorites);
      const emptyRecent = new Map<string, number>();
      return [...list].sort(
        (a, b) =>
          scoreToolMatch(b, q, tokens, emptyRecent, favSet) -
          scoreToolMatch(a, q, tokens, emptyRecent, favSet)
      );
    }
    return list;
  }, [categoryTools, onlyInteractive, formatFilter, filter, sortMode, favorites]);

  const catNumber = Math.max(1, CATEGORIES.findIndex((c) => c.id === categoryId) + 1);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <button
        type="button"
        onClick={onBack}
        className="glass-pill inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] lg:hidden"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>{t('common.back')}</span>
      </button>

      {/* Category Hero Banner (jellykit.site style) */}
      <div className="cat-banner relative overflow-hidden rounded-[14px] p-6 sm:p-9 space-y-5">
        <CategoryIcon
          categoryId={meta.id}
          className="pointer-events-none hidden md:block absolute right-8 -bottom-6 h-48 w-48 opacity-[0.07] text-[var(--ink)]"
        />

        <div className="relative space-y-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink-2)]">
            <span className="rounded-[6px] bg-[var(--surface)] border border-[var(--edge)] px-2 py-0.5 font-mono text-[11px] font-bold text-[var(--ink)] shadow-[var(--sh-sm)]">
              {String(catNumber).padStart(2, '0')}
            </span>
            <span>Category</span>
          </div>

          <h1 className="text-[42px] sm:text-[60px] lg:text-[72px] font-extrabold leading-[0.95] tracking-[-0.04em] text-[var(--ink)]">
            {meta.name}
          </h1>

          <p className="text-[14px] sm:text-[15px] text-[var(--ink-2)] max-w-2xl leading-relaxed">
            {meta.description}
          </p>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-4 pt-1">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-[8px] bg-[var(--ink)] px-3 py-1.5 text-[12.5px] font-extrabold text-[var(--paper)] shadow-[var(--sh-sm)]">
              {t('dash.toolsCountLabel', { count: categoryTools.length })}
            </span>
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[var(--ink-2)]">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              <span>{t('hero.localBadge')}</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-2 rounded-[8px] bg-[var(--field)] border border-[var(--edge)] px-3 py-1.5 shadow-[var(--sh-sm)]">
              <Search className="h-3.5 w-3.5 text-[var(--ink-3)]" />
              <input
                id="category-filter"
                name="category-filter"
                type="text"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t('common.filterInCategory', {
                  name: tCat(meta.id, meta.shortName),
                })}
                className="w-40 bg-transparent text-xs text-[var(--ink)] placeholder:text-[var(--ink-3)] focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyInteractive((v) => !v)}
              className={`rounded-[8px] px-3 py-1.5 text-[11px] font-bold uppercase transition ${
                onlyInteractive
                  ? 'hw-primary'
                  : 'glass-pill text-[var(--ink-2)]'
              }`}
            >
              {t('common.live')}
            </button>
          </div>
        </div>
      </div>

      {/* Featured */}
      {!filter.trim() && formatFilter === 'all' && featuredTools.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-[22px] sm:text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)] shrink-0">
              {t('dash.featured')}
            </h2>
            <div className="h-px flex-1 bg-[var(--line-soft)]" />
          </div>
          <div
            className={`grid grid-cols-1 gap-3 ${
              featuredTools.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
            }`}
          >
            {featuredTools.map((tool) => (
              <RouteLink
                key={tool.id}
                data-cat={tool.category}
                to={{ view: 'tool', toolId: tool.id }}
                onNavigate={() => onOpenTool(tool.id)}
                className="glass-panel glass-interactive overflow-hidden text-left flex flex-col justify-between group"
              >
                <div className="cat-featured-strip px-4 pt-3 pb-4 border-b border-[var(--edge)] flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[var(--ink-2)]">{meta.shortName}</span>
                  <span className="text-[11px] font-bold text-[var(--ink-2)]">Featured</span>
                </div>
                <div className="p-4 flex flex-col justify-between gap-3 flex-1 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="cat-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]">
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                      </span>
                      <span className="truncate text-[16px] font-extrabold tracking-[-0.02em] text-[var(--ink)] group-hover:underline">
                        {tool.name}
                      </span>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-3)]" />
                  </div>
                  <p className="text-[12.5px] text-[var(--ink-2)] leading-relaxed">
                    {tool.description}
                  </p>
                </div>
              </RouteLink>
            ))}
          </div>
        </section>
      )}

      {/* Popular */}
      {!filter.trim() && formatFilter === 'all' && popularTools.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-4">
            <h2 className="text-[22px] sm:text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)] shrink-0">
              {t('common.popular')}
            </h2>
            <div className="h-px flex-1 bg-[var(--line-soft)]" />
          </div>
          <div
            className={`grid grid-cols-1 sm:grid-cols-2 gap-2.5 ${
              popularTools.length <= 2
                ? 'lg:grid-cols-2'
                : popularTools.length === 8 || popularTools.length === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-5'
            }`}
          >
            {popularTools.map((tool) => (
              <RouteLink
                key={tool.id}
                data-cat={tool.category}
                to={{ view: 'tool', toolId: tool.id }}
                onNavigate={() => onOpenTool(tool.id)}
                className="glass-pill rounded-md p-3.5 text-left flex items-start gap-2.5 group"
              >
                <span className="cat-badge flex h-7 w-7 shrink-0 items-center justify-center rounded">
                  <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="text-xs font-semibold text-[var(--text-primary)] group-hover:underline leading-tight">
                    {tool.name}
                  </div>
                  <p className="line-clamp-2 text-[11px] text-[var(--text-muted)]">
                    {tool.description}
                  </p>
                </div>
              </RouteLink>
            ))}
          </div>
        </section>
      )}

      {/* Sort & Input Format Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line-soft)] pb-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)] mr-3">
            {tCat(meta.id, meta.shortName)} ({tools.length})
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
                {t('common.all')}
              </button>
              {availableFormats.map((fmt) => {
                const count = categoryTools.filter((t) => t.inputTag === fmt).length;
                return (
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
                    {fmt} {count}
                  </button>
                );
              })}
              {otherCount > 0 && (
                <button
                  type="button"
                  onClick={() => setFormatFilter('__other__')}
                  className={`rounded px-2.5 py-1 font-mono text-[10px] uppercase ${
                    formatFilter === '__other__'
                      ? 'hw-primary'
                      : 'glass-pill text-[var(--text-secondary)]'
                  }`}
                >
                  Other {otherCount}
                </button>
              )}
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: 'recommended', label: t('common.recommended') },
              { id: 'popular', label: t('common.popular') },
              { id: 'az', label: t('common.az') },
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
          {t('common.noToolsMatched', { name: tCat(meta.id, meta.name) })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {tools.map((tool) => {
            const isFav = favorites.includes(tool.id);
            return (
              <div
                key={tool.id}
                data-cat={tool.category}
                className="relative glass-panel glass-interactive rounded-lg hover:border-[var(--cat-border)]"
              >
                <RouteLink
                  to={{ view: 'tool', toolId: tool.id }}
                  onNavigate={() => onOpenTool(tool.id)}
                  className="p-4 flex flex-col justify-between gap-3 group h-full"
                >
                  <div className="space-y-2">
                    <div className="flex items-start gap-2.5 pr-7 min-w-0">
                      <span className="cat-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]">
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                      </span>
                      <h3 className="text-[14px] font-extrabold text-[var(--ink)] group-hover:underline transition leading-tight">
                        {tool.name}
                      </h3>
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
                </RouteLink>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(tool.id)}
                  aria-label={`Favorite ${tool.name}`}
                  className="absolute top-3.5 right-3.5 z-10 shrink-0 rounded p-1 text-[var(--ink-3)] hover:text-[var(--ink)] transition"
                >
                  <Star
                    className={`h-3.5 w-3.5 ${
                      isFav ? 'fill-[var(--yellow)] text-[var(--ink)]' : ''
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <section className="glass-panel p-5 sm:p-6 space-y-2">
        <h2 className="text-[15px] font-extrabold text-[var(--ink)]">
          About {meta.name} on Jellykit
        </h2>
        <p className="text-[12.5px] leading-relaxed text-[var(--ink-2)]">
          All {meta.count} {meta.name.toLowerCase()} execute directly inside your browser using
          local memory, Web Workers, Canvas, and standard Web APIs. Files never leave your device,
          and every tool is free to use without accounts or daily caps.
        </p>
      </section>

      {onNavigateCategory && (
        <section className="pt-4 border-t border-[var(--border-plate)] space-y-3">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
            {t('common.otherCategories')}
          </h2>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.filter((c) => c.showInDirectory && c.id !== categoryId).map((cat) => (
              <RouteLink
                key={cat.id}
                data-cat={cat.id}
                to={{ view: 'category', categoryId: cat.id }}
                onNavigate={() => onNavigateCategory(cat.id)}
                className="glass-pill inline-flex items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              >
                <span className="cat-badge flex h-4 w-4 items-center justify-center rounded">
                  <CategoryIcon categoryId={cat.id} className="h-2.5 w-2.5" />
                </span>
                <span>{tCat(cat.id, cat.shortName)}</span>
              </RouteLink>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
