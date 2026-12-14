import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  X,
  ArrowRight,
  File as FileIcon,
  FolderUp,
  Sparkles,
} from 'lucide-react';
import { TOOLS, formatBytes, getCategoryMeta } from '../data/catalog';
import { matchesToolTokens, scoreToolMatch } from '../utils/toolSearch';
import { ToolIcon } from './ToolIcons';
import { useI18n } from '../i18n/I18nContext';
import type { DroppedPayload, ToolItem } from '../types/jellykit';

export interface StagedDropContext {
  title: string;
  subtitle: string;
  kindBadge: string;
  payload: DroppedPayload;
  matchingTags: string[];
  boostedIds: string[];
  /** Extra keywords to surface relevant tools even when inputTag isn't set */
  boostKeywords?: string[];
}

interface DropActionModalProps {
  open: boolean;
  staged: StagedDropContext | null;
  onClose: () => void;
  onChangeFile: () => void;
  onSelectTool: (toolId: string, payload: DroppedPayload) => void;
}

const UNIVERSAL_FILE_TOOL_IDS = [
  'zip-creator',
  'hash-generator',
  'base64',
  'base64-decode',
];

export const DropActionModal: React.FC<DropActionModalProps> = ({
  open,
  staged,
  onClose,
  onChangeFile,
  onSelectTool,
}) => {
  const { t, tCat } = useI18n();
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'compatible' | 'all'>('compatible');
  const [showAllCompatible, setShowAllCompatible] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTab('compatible');
      setShowAllCompatible(false);
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open, staged]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const liveTools = useMemo(() => TOOLS.filter((tool) => tool.implemented), []);

  const compatibleTools = useMemo<ToolItem[]>(() => {
    if (!staged) return [];
    const tagSet = new Set(staged.matchingTags);
    const boostOrder = new Map(staged.boostedIds.map((id, idx) => [id, idx]));
    const universalSet = new Set(
      staged.payload.files && staged.payload.files.length > 0 ? UNIVERSAL_FILE_TOOL_IDS : []
    );
    const extraKeywords = (staged.boostKeywords ?? []).map((k) => k.toLowerCase());

    const matched = liveTools.filter((tool) => {
      if (boostOrder.has(tool.id)) return true;
      if (tool.inputTag && tagSet.has(tool.inputTag)) return true;
      if (universalSet.has(tool.id)) return true;
      if (extraKeywords.length > 0) {
        const hay = `${tool.name} ${tool.description} ${tool.keywords.join(' ')}`.toLowerCase();
        if (extraKeywords.some((kw) => hay.includes(kw))) return true;
      }
      return false;
    });

    return matched.sort((a, b) => {
      const aBoost = boostOrder.get(a.id);
      const bBoost = boostOrder.get(b.id);
      if (aBoost !== undefined && bBoost !== undefined) return aBoost - bBoost;
      if (aBoost !== undefined) return -1;
      if (bBoost !== undefined) return 1;

      const aUni = universalSet.has(a.id) ? 1 : 0;
      const bUni = universalSet.has(b.id) ? 1 : 0;
      if (aUni !== bUni) return aUni - bUni;

      const aRank = a.mostUsedRank ?? 999;
      const bRank = b.mostUsedRank ?? 999;
      if (aRank !== bRank) return aRank - bRank;

      if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1;
      if (Boolean(a.popular) !== Boolean(b.popular)) return a.popular ? -1 : 1;

      return a.name.localeCompare(b.name);
    });
  }, [liveTools, staged]);

  const visibleTools = useMemo(() => {
    const pool = tab === 'compatible' ? compatibleTools : liveTools;
    const q = query.trim().toLowerCase();
    if (!q) {
      if (tab === 'compatible' && !showAllCompatible) {
        return pool.slice(0, 12);
      }
      if (tab === 'all') {
        return pool.slice(0, 30);
      }
      return pool;
    }
    const tokens = q.split(/\s+/).filter(Boolean);
    const emptyRecents = new Map<string, number>();
    const emptyFavorites = new Set<string>();
    return pool
      .filter((tool) => matchesToolTokens(tool, tokens))
      .sort(
        (a, b) =>
          scoreToolMatch(b, q, tokens, emptyRecents, emptyFavorites) -
          scoreToolMatch(a, q, tokens, emptyRecents, emptyFavorites)
      );
  }, [tab, compatibleTools, liveTools, query, showAllCompatible]);

  if (!open || !staged) return null;

  const fileCount = staged.payload.files?.length ?? 0;
  const totalBytes =
    staged.payload.files?.reduce((sum, f) => sum + f.size, 0) ?? 0;
  const isSearching = query.trim().length > 0;
  const hasMoreCompatible =
    tab === 'compatible' && !isSearching && !showAllCompatible && compatibleTools.length > 12;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('drop.modalTitle')}
      className="fixed inset-0 z-50 flex items-start justify-center pt-[8vh] sm:pt-[10vh] px-4 pb-6"
    >
      <div onClick={onClose} className="fixed inset-0 bg-black/45 backdrop-blur-[2px]" />

      <div className="glass-elevated relative z-10 w-full max-w-xl max-h-[78vh] flex flex-col overflow-hidden">
        {/* Compact Header */}
        <div className="border-b border-[var(--edge)] bg-[var(--paper)] px-4 py-3 space-y-2.5 shrink-0">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--yellow)] border border-[var(--edge)] text-[#111110] shadow-[var(--sh-sm)]">
                <FileIcon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[14.5px] font-extrabold tracking-[-0.015em] text-[var(--ink)] truncate">
                    {t('drop.modalTitle')}
                  </h2>
                  <span className="shrink-0 rounded-full bg-[var(--surface-2)] border border-[var(--edge)] px-2 py-0.5 text-[10px] font-bold text-[var(--ink-2)]">
                    {staged.kindBadge}
                  </span>
                </div>
                <p className="truncate text-[11.5px] text-[var(--ink-3)]">
                  {staged.title}
                  {fileCount > 0 ? ` · ${formatBytes(totalBytes)}` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={onChangeFile}
                className="glass-pill inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-[11.5px] font-bold text-[var(--ink)]"
              >
                <FolderUp className="h-3.5 w-3.5 text-[var(--ink-2)]" />
                <span className="hidden sm:inline">{t('drop.changeFile')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="glass-pill flex h-7 w-7 items-center justify-center rounded-[7px] text-[var(--ink-2)] hover:text-[var(--ink)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Compact Search + Tabs */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex-1 flex items-center gap-2 rounded-[8px] bg-[var(--field)] border border-[var(--edge)] px-2.5 py-1.5 shadow-[var(--sh-sm)]">
              <Search className="h-3.5 w-3.5 shrink-0 text-[var(--ink-3)]" />
              <input
                ref={inputRef}
                id="drop-action-search"
                name="drop-action-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('drop.searchActions')}
                className="w-full bg-transparent text-[12.5px] text-[var(--ink)] placeholder:text-[var(--ink-3)] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                  className="text-[11px] font-bold text-[var(--ink-3)] hover:text-[var(--ink)]"
                >
                  {t('common.clear')}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setTab('compatible')}
                className={`inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1.5 text-[11.5px] font-bold transition ${
                  tab === 'compatible'
                    ? 'hw-primary'
                    : 'glass-pill text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                <Sparkles className="h-3 w-3" />
                <span>{t('drop.tabCompatible', { count: compatibleTools.length })}</span>
              </button>
              <button
                type="button"
                onClick={() => setTab('all')}
                className={`rounded-[7px] px-2.5 py-1.5 text-[11.5px] font-bold transition ${
                  tab === 'all'
                    ? 'hw-primary'
                    : 'glass-pill text-[var(--ink-2)] hover:text-[var(--ink)]'
                }`}
              >
                {t('drop.tabAllTools', { count: liveTools.length })}
              </button>
            </div>
          </div>
        </div>

        {/* Sleek Compact Tool List */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-[var(--surface)] space-y-2.5">
          {visibleTools.length === 0 ? (
            <div className="rounded-[10px] border border-dashed border-[var(--edge-strong)] bg-[var(--paper)] p-6 text-center space-y-2.5">
              <p className="text-xs font-semibold text-[var(--ink-2)]">
                {t('drop.noMatchingTools')}
              </p>
              {tab === 'compatible' && (
                <button
                  type="button"
                  onClick={() => setTab('all')}
                  className="hw-primary inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-xs font-extrabold"
                >
                  <span>{t('drop.tabAllTools', { count: liveTools.length })}</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                {visibleTools.map((tool) => {
                  const cat = getCategoryMeta(tool.category);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      data-cat={tool.category}
                      onClick={() => {
                        onSelectTool(tool.id, staged.payload);
                        onClose();
                      }}
                      className="flex items-center justify-between gap-2.5 rounded-[9px] border border-[var(--edge)] bg-[var(--paper)] hover:bg-[var(--surface-2)] hover:border-[var(--cat-border)] px-2.5 py-2 text-left transition group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="cat-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px]">
                          <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-[13px] font-bold text-[var(--ink)] leading-tight group-hover:underline">
                            {tool.name}
                          </div>
                          <div className="truncate text-[11px] text-[var(--ink-3)] leading-tight mt-0.5">
                            {tab === 'all' ? `${tCat(cat.id, cat.shortName)} · ${tool.description}` : tool.description}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-4)] group-hover:text-[var(--ink)] transition" />
                    </button>
                  );
                })}
              </div>

              {hasMoreCompatible && (
                <div className="pt-1 flex justify-center">
                  <button
                    type="button"
                    onClick={() => setShowAllCompatible(true)}
                    className="glass-pill rounded-[8px] px-3 py-1.5 text-[11.5px] font-bold text-[var(--ink-2)] hover:text-[var(--ink)]"
                  >
                    Show all {compatibleTools.length} compatible tools
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
