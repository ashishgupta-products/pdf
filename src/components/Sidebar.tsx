import React, { useEffect, useState } from 'react';
import {
  Home,
  Clock,
  Star,
  Search,
  ChevronRight,
  ChevronLeft,
  ShieldCheck,
  Mail,
  Settings,
  Coffee,
  BookOpen,
  X,
} from 'lucide-react';
import { CATEGORIES, TOOLS, getToolById } from '../data/catalog';
import { CategoryIcon } from './GlassUI';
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
      className={`flex h-full flex-col glass-chrome border-r transition-all duration-150 ${
        collapsed ? 'w-[72px]' : 'w-[256px]'
      }`}
    >
      {/* Hardware Brand Plate */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3 shrink-0">
        <button
          type="button"
          onClick={() => navigate({ view: 'dashboard' })}
          className="flex items-center gap-2.5 rounded-md px-1 py-1 text-left transition hover:opacity-80"
        >
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#181817] dark:bg-[#f2f0ea] border border-black/20">
            <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
          </div>
          {!collapsed && (
            <div className="flex items-baseline gap-1.5">
              <span className="text-[14px] font-bold tracking-tight uppercase text-[var(--text-primary)]">
                Jellykit
              </span>
              <span className="font-mono text-[10px] text-[var(--text-muted)]">WK-01</span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/8 hover:text-[var(--text-primary)] transition"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/8"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Recessed Search Key */}
      <div className="px-3 pb-3 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          title="Search tools (Ctrl+K)"
          className={`glass-recessed flex w-full items-center rounded-md text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-primary)] transition ${
            collapsed ? 'justify-center p-2' : 'justify-between px-3 py-2'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Search className="h-3.5 w-3.5 shrink-0" />
            {!collapsed && <span className="truncate font-mono text-[11px]">SEARCH</span>}
          </span>
          {!collapsed && (
            <kbd className="shrink-0 rounded border border-[var(--border-plate)] bg-[var(--surface-plate)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--text-muted)]">
              ^K
            </kbd>
          )}
        </button>
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto px-3 pb-4 space-y-5">
        <div className="space-y-0.5">
          {[
            { view: 'dashboard' as const, label: 'Home', icon: Home, count: 0 },
            { view: 'recent' as const, label: 'Recent', icon: Clock, count: recentCount },
            { view: 'favorites' as const, label: 'Favorites', icon: Star, count: favoritesCount },
          ].map((item) => {
            const active = isNavActive(item.view);
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate({ view: item.view })}
                className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] font-medium transition ${
                  active
                    ? 'bg-[var(--text-primary)] text-[var(--bg-base)] border border-transparent shadow-2xs'
                    : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-plate)] hover:text-[var(--text-primary)]'
                } ${collapsed ? 'justify-center px-0' : ''}`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <item.icon className="h-3.5 w-3.5 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </span>
                {!collapsed && (
                  <span className="flex items-center gap-2 shrink-0">
                    {item.count > 0 && (
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          active ? 'opacity-80' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                    {active && <span className="h-1.5 w-1.5 rounded-full bg-[var(--cat)]" />}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tools by Category */}
        <div className="space-y-0.5 pb-4">
          {!collapsed && (
            <div className="px-2.5 pb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
              Modules
            </div>
          )}
          {CATEGORIES.map((cat) => {
            const isActiveCat = activeCategoryId === cat.id;
            const isExpanded = expandedCat === cat.id && !collapsed;
            const catTools = TOOLS.filter((t) => t.category === cat.id);
            const hasSubmenu = catTools.length > 1;

            return (
              <div key={cat.id} data-cat={cat.id}>
                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => navigate({ view: 'category', categoryId: cat.id })}
                    title={collapsed ? `${cat.shortName} (${cat.count})` : undefined}
                    className={`flex flex-1 min-w-0 items-center justify-between rounded-md px-2 py-1.5 text-[13px] font-medium transition ${
                      isActiveCat
                        ? 'bg-[var(--cat)] border border-black/15 text-[#111110] shadow-xs font-semibold'
                        : 'border border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-plate)] hover:border-[var(--border-plate)] hover:text-[var(--text-primary)]'
                    } ${collapsed ? 'justify-center px-0' : ''}`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded ${
                          isActiveCat
                            ? 'bg-black/10 text-[#111110]'
                            : 'cat-badge'
                        }`}
                      >
                        <CategoryIcon categoryId={cat.id} className="h-3 w-3" />
                      </span>
                      {!collapsed && <span className="truncate">{cat.shortName}</span>}
                    </span>
                    {!collapsed && (
                      <span
                        className={`ml-2 shrink-0 font-mono text-[11px] tabular-nums ${
                          isActiveCat ? 'text-[#111110]/75' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {String(cat.count).padStart(2, '0')}
                      </span>
                    )}
                  </button>

                  {!collapsed && hasSubmenu && (
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCat((prev) => (prev === cat.id ? null : cat.id))
                      }
                      aria-label={`Toggle ${cat.shortName} tools`}
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md transition ${
                        isActiveCat
                          ? 'text-[var(--text-primary)] hover:bg-black/8 dark:hover:bg-white/10'
                          : 'text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/8'
                      }`}
                    >
                      <ChevronRight
                        className={`h-3 w-3 transition-transform duration-150 ${
                          isExpanded ? 'rotate-90' : ''
                        }`}
                      />
                    </button>
                  )}
                </div>

                {isExpanded && (
                  <div className="ml-3.5 border-l-2 border-[var(--cat)] pl-2.5 py-1 space-y-0.5 max-h-64 overflow-y-auto">
                    {catTools.map((tool) => {
                      const isActiveTool =
                        route.view === 'tool' && route.toolId === tool.id;
                      return (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => navigate({ view: 'tool', toolId: tool.id })}
                          className={`flex w-full items-center justify-between rounded px-2 py-1 text-xs transition ${
                            isActiveTool
                              ? 'bg-[var(--text-primary)] text-[var(--bg-base)] font-semibold'
                              : 'text-[var(--text-muted)] hover:bg-[var(--surface-plate)] hover:text-[var(--text-primary)]'
                          }`}
                        >
                          <span className="truncate">{tool.name}</span>
                        </button>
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
      <div className="shrink-0 border-t border-[var(--border-plate)] p-3 space-y-2">
        {!collapsed && (
          <a
            href="https://buymeacoffee.com/abhinavxj"
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-center gap-2 rounded-md bg-[#f6dc84] border border-black/15 px-3 py-2 text-xs font-semibold text-[#111110] hover:brightness-95 transition"
          >
            <Coffee className="h-3.5 w-3.5" />
            <span>Buy me a coffee</span>
          </a>
        )}

        <nav
          aria-label="Footer"
          className={`flex items-center ${
            collapsed ? 'flex-col gap-1' : 'justify-between px-0.5'
          }`}
        >
          {(
            [
              { view: 'blog' as const, label: 'Blog', icon: BookOpen },
              { view: 'contact' as const, label: 'Contact', icon: Mail },
              { view: 'privacy' as const, label: 'Privacy', icon: ShieldCheck },
              { view: 'settings' as const, label: 'Settings', icon: Settings },
            ]
          ).map((item) => {
            const active = route.view === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => navigate({ view: item.view })}
                title={item.label}
                className={`flex items-center gap-1 rounded px-1.5 py-1 text-[11px] transition ${
                  active
                    ? 'font-semibold text-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                <item.icon className="h-3.5 w-3.5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-screen sticky top-0 z-30 shrink-0">
        {sidebarContent}
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div onClick={onCloseMobile} className="fixed inset-0 bg-black/45" />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
