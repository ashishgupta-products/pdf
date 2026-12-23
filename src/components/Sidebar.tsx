import React, { useEffect, useState } from 'react';
import {
  Home,
  Clock,
  Star,
  Search,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Mail,
  Settings,
  Coffee,
  BookOpen,
  X,
} from 'lucide-react';
import { CATEGORIES, TOOLS, getToolById } from '../data/catalog';
import { BUY_ME_A_COFFEE_URL } from '../config/support';
import { useI18n } from '../i18n/I18nContext';
import { CategoryIcon, JellykitLogo } from './GlassUI';
import { RouteLink } from './RouteLink';
import type { ActiveRoute, CategoryId } from '../types/jellykit';

interface SidebarProps {
  route: ActiveRoute;
  collapsed: boolean;
  mobileOpen: boolean;
  favoritesCount: number;
  recentCount: number;
  onToggleCollapse: () => void;
  onCloseMobile: () => void;
  onNavigate: (route: ActiveRoute) => void;
  onOpenSearch: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  route,
  collapsed,
  mobileOpen,
  favoritesCount,
  recentCount,
  onToggleCollapse,
  onCloseMobile,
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

  const [expandedCat, setExpandedCat] = useState<CategoryId | null>(activeCategoryId);

  useEffect(() => {
    if (activeCategoryId) {
      setExpandedCat(activeCategoryId);
    }
  }, [activeCategoryId]);

  const navigate = (next: ActiveRoute) => {
    onNavigate(next);
    onCloseMobile();
  };

  const isNavActive = (view: ActiveRoute['view']) => route.view === view;

  const sidebarContent = (
    <aside
      aria-label="Main navigation"
      className={`flex h-full flex-col bg-[var(--paper-2)] border-r border-[var(--edge)] transition-all duration-150 ${
        collapsed ? 'w-[72px]' : 'w-[248px]'
      }`}
    >
      {/* Top 56px Brand Bar */}
      <div className="h-14 flex items-center justify-between px-3.5 border-b border-[var(--edge)] shrink-0">
        <RouteLink
          to={{ view: 'dashboard' }}
          onNavigate={() => navigate({ view: 'dashboard' })}
          className="flex items-center gap-2.5 rounded-md px-1 py-1 text-left transition hover:opacity-85"
        >
          <JellykitLogo />
          {!collapsed && (
            <span className="text-[17px] leading-none font-black tracking-[-0.04em] uppercase text-[var(--ink)]">
              JELLYKIT
            </span>
          )}
        </RouteLink>

        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md border border-transparent text-[var(--ink-3)] hover:bg-[var(--surface)] hover:border-[var(--edge)] hover:text-[var(--ink)] transition"
        >
          {collapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-3)] hover:bg-[var(--surface)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Search Everything Box */}
      <div className="p-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          title="Search everything (Ctrl+K)"
          className={`flex w-full items-center rounded-[10px] bg-[var(--field)] border border-[var(--edge)] shadow-[var(--sh-sm)] text-[13px] font-medium text-[var(--ink-3)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)] transition ${
            collapsed ? 'justify-center h-10 px-0' : 'justify-between h-10 px-3'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span className="truncate">{t('nav.searchEverything')}</span>}
          </span>
          {!collapsed && (
            <span className="flex items-center gap-1 shrink-0">
              <kbd className="kbd-chip">Ctrl</kbd>
              <kbd className="kbd-chip">K</kbd>
            </span>
          )}
        </button>
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-4">
        <div className="space-y-0.5">
          {[
            { view: 'dashboard' as const, label: t('nav.home'), icon: Home, count: 0 },
            { view: 'recent' as const, label: t('nav.recent'), icon: Clock, count: recentCount },
            { view: 'favorites' as const, label: t('nav.favorites'), icon: Star, count: favoritesCount },
          ].map((item) => {
            const active = isNavActive(item.view);
            return (
              <RouteLink
                key={item.view}
                to={{ view: item.view }}
                onNavigate={() => navigate({ view: item.view })}
                className={`flex w-full h-9 items-center justify-between rounded-[8px] px-2.5 text-[13.5px] font-bold transition ${
                  active
                    ? 'bg-[var(--ink)] text-[var(--paper)] border-2 border-[var(--edge)] shadow-[var(--sh-sm)]'
                    : 'border border-transparent text-[var(--ink-2)] hover:bg-[var(--surface)] hover:border-[var(--edge)] hover:text-[var(--ink)]'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <item.icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && item.count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'opacity-80' : 'text-[var(--ink-3)]'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </RouteLink>
            );
          })}
        </div>

        {/* Tools by Category */}
        <div className="space-y-1 pb-4">
          {!collapsed && (
            <div className="px-2 pb-1 text-[11px] font-bold text-[var(--ink-3)]">
              {t('nav.tools')}
            </div>
          )}
          {CATEGORIES.map((cat) => {
            const isActiveCat = activeCategoryId === cat.id;
            const isExpanded = expandedCat === cat.id && !collapsed;
            const catTools = TOOLS.filter((t) => t.category === cat.id);
            const hasSubmenu = catTools.length > 1;

            return (
              <div key={cat.id} data-cat={cat.id} className="space-y-1">
                <div
                  className={`flex items-center rounded-[8px] transition ${
                    isActiveCat
                      ? 'bg-[var(--cat)] border border-[var(--edge)] text-[#111110] shadow-[var(--sh-sm)]'
                      : 'border border-transparent hover:bg-[var(--surface)] hover:border-[var(--edge)]'
                  }`}
                >
                  <RouteLink
                    to={{ view: 'category', categoryId: cat.id }}
                    onNavigate={() => navigate({ view: 'category', categoryId: cat.id })}
                    title={collapsed ? `${cat.shortName} (${cat.count})` : undefined}
                    className={`flex flex-1 min-w-0 items-center justify-between px-2 py-1.5 text-[13.5px] transition ${
                      isActiveCat
                        ? 'font-bold text-[#111110]'
                        : 'font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]'
                    } ${collapsed ? 'justify-center px-0' : ''}`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] ${
                          isActiveCat ? 'bg-black/10 text-[#111110]' : 'cat-badge'
                        }`}
                      >
                        <CategoryIcon categoryId={cat.id} className="h-3.5 w-3.5" />
                      </span>
                      {!collapsed && (
                        <span className="truncate">{tCat(cat.id, cat.shortName)}</span>
                      )}
                    </span>
                    {!collapsed && (
                      <span
                        className={`ml-2 shrink-0 text-[12px] font-semibold tabular-nums ${
                          isActiveCat ? 'text-[#111110]/75' : 'text-[var(--ink-3)]'
                        }`}
                      >
                        {cat.count}
                      </span>
                    )}
                  </RouteLink>

                  {!collapsed && hasSubmenu && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCat((prev) => (prev === cat.id ? null : cat.id))
                      }
                      aria-label={`Toggle ${cat.shortName} tools`}
                      className={`mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded transition ${
                        isActiveCat
                          ? 'text-[#111110] hover:bg-black/10'
                          : 'text-[var(--ink-3)] hover:text-[var(--ink)]'
                      }`}
                    >
                      <ChevronRight
                        className={`h-3.5 w-3.5 transition-transform duration-150 ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="ml-2.5 rounded-[10px] border border-[var(--edge)] bg-[var(--cat-soft)] p-1.5 space-y-0.5 max-h-60 overflow-y-auto">
                    {catTools.map((tool) => {
                      const isActiveTool =
                        route.view === 'tool' && route.toolId === tool.id;
                      return (
                        <RouteLink
                          key={tool.id}
                          to={{ view: 'tool', toolId: tool.id }}
                          onNavigate={() => navigate({ view: 'tool', toolId: tool.id })}
                          className={`flex w-full items-center justify-between rounded-[6px] px-2.5 py-1 text-left text-[12.5px] transition ${
                            isActiveTool
                              ? 'bg-[var(--ink)] text-[var(--paper)] font-semibold'
                              : 'text-[var(--ink-2)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
                          }`}
                        >
                          <span className="truncate">{tool.name}</span>
                        </RouteLink>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pinned Footer */}
      <div className="shrink-0 border-t border-[var(--edge)] p-3 space-y-2.5">
        {!collapsed && (
          <a
            href={BUY_ME_A_COFFEE_URL}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--yellow)] border border-[var(--edge)] shadow-[var(--sh-sm)] px-3 py-2 text-[13px] font-bold text-[#111110] hover:brightness-95 transition"
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>{t('dash.buyCoffee')}</span>
          </a>
        )}

        <nav
          aria-label="Footer"
          className={`flex items-center ${
            collapsed ? 'flex-col gap-1.5' : 'justify-between px-1'
          }`}
        >
          {(
            [
              { view: 'blog' as const, label: t('nav.blog'), icon: BookOpen },
              { view: 'contact' as const, label: t('nav.contact'), icon: Mail },
              { view: 'privacy' as const, label: t('nav.privacy'), icon: ShieldCheck },
              { view: 'settings' as const, label: t('nav.settings'), icon: Settings },
            ]
          ).map((item) => {
            const active = route.view === item.view;
            return (
              <RouteLink
                key={item.view}
                to={{ view: item.view }}
                onNavigate={() => navigate({ view: item.view })}
                title={item.label}
                className={`rounded px-1 py-0.5 text-[12px] transition ${
                  active
                    ? 'font-bold text-[var(--ink)] underline underline-offset-4'
                    : 'font-medium text-[var(--ink-3)] hover:text-[var(--ink)]'
                }`}
              >
                {collapsed ? <item.icon className="h-3.5 w-3.5" /> : item.label}
              </RouteLink>
            );
          })}
        </nav>
      </div>
    </aside>
  );

  return (
    <>
      <div className="no-print hidden lg:block h-screen sticky top-0 z-30 shrink-0">
        {sidebarContent}
      </div>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div onClick={onCloseMobile} className="fixed inset-0 bg-black/45" />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
