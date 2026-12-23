import React, { useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { CATEGORIES, TOOLS, getToolById } from '../data/catalog';
import { useI18n } from '../i18n/I18nContext';
import { CategoryIcon } from './GlassUI';
import { RouteLink } from './RouteLink';
import type { ActiveRoute, CategoryId } from '../types/jellykit';

interface MobileToolsSheetProps {
  open: boolean;
  route: ActiveRoute;
  onClose: () => void;
  onNavigate: (route: ActiveRoute) => void;
  onOpenSearch: () => void;
}

export const MobileToolsSheet: React.FC<MobileToolsSheetProps> = ({
  open,
  route,
  onClose,
  onNavigate,
  onOpenSearch,
}) => {
  const { t, tCat } = useI18n();

  const activeCategoryId: CategoryId | null =
    route.view === 'category'
      ? route.categoryId
      : route.view === 'tool'
        ? (getToolById(route.toolId)?.category ?? null)
        : null;

  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  const openCategory = (categoryId: CategoryId) => {
    onNavigate({ view: 'category', categoryId });
    onClose();
  };

  return (
    <div className="no-print fixed inset-0 z-50 lg:hidden flex flex-col justify-end">
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-black/45 transition-opacity"
      />

      <section
        role="dialog"
        aria-modal="true"
        aria-label={t('nav.tools')}
        className="sheet-slide-up relative z-10 w-full h-[75dvh] max-h-[75vh] rounded-t-[18px] border-t border-[var(--edge-strong)] bg-[var(--paper-2)] shadow-[var(--sh-lg)] flex flex-col overflow-hidden pb-[env(safe-area-inset-bottom)]"
      >
        {/* Drag Handle + Sheet Header */}
        <div className="shrink-0 border-b border-[var(--edge)] bg-[var(--paper)] px-4 pt-2.5 pb-3 space-y-2.5">
          <div className="mx-auto h-1 w-10 rounded-full bg-[var(--edge-strong)]" />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-[16px] font-extrabold tracking-tight text-[var(--ink)]">
                {t('nav.tools')}
              </h2>
              <span className="rounded-full border border-[var(--edge)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-bold tabular-nums text-[var(--ink-2)]">
                {TOOLS.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
                className="glass-pill inline-flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-bold text-[var(--ink)]"
              >
                <Search className="h-3.5 w-3.5 text-[var(--ink-3)]" />
                <span className="capitalize">{t('nav.searchShort')}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close tools sheet"
                className="glass-pill flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-2)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 2-Column Tool Categories Grid — Direct Navigation (No Dropdowns) */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 gap-2">
            {CATEGORIES.map((cat) => {
              const isActiveCat = activeCategoryId === cat.id;

              return (
                <RouteLink
                  key={cat.id}
                  data-cat={cat.id}
                  to={{ view: 'category', categoryId: cat.id }}
                  onNavigate={() => openCategory(cat.id)}
                  className={`flex items-center justify-between gap-2 rounded-[11px] px-2.5 py-2.5 text-left transition min-w-0 ${
                    isActiveCat
                      ? 'bg-[var(--cat)] border border-[var(--edge)] text-[#111110] shadow-[var(--sh-sm)]'
                      : 'bg-[var(--surface)] border border-[var(--edge)] text-[var(--ink)] hover:bg-[var(--surface-2)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] ${
                        isActiveCat ? 'bg-black/10 text-[#111110]' : 'cat-badge'
                      }`}
                    >
                      <CategoryIcon categoryId={cat.id} className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate text-[13px] font-bold">
                      {tCat(cat.id, cat.shortName)}
                    </span>
                  </span>

                  <span
                    className={`shrink-0 text-[11px] font-semibold tabular-nums ${
                      isActiveCat ? 'text-[#111110]/75' : 'text-[var(--ink-3)]'
                    }`}
                  >
                    {cat.count}
                  </span>
                </RouteLink>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
