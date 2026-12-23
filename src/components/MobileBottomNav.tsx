import React from 'react';
import { Home, Search, Star, Clock, LayoutGrid } from 'lucide-react';
import { useI18n } from '../i18n/I18nContext';
import { RouteLink } from './RouteLink';
import type { ActiveRoute } from '../types/jellykit';

interface MobileBottomNavProps {
  route: ActiveRoute;
  searchOpen: boolean;
  toolsSheetOpen: boolean;
  favoritesCount: number;
  recentCount: number;
  onNavigate: (route: ActiveRoute) => void;
  onOpenSearch: () => void;
  onToggleToolsSheet: () => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  route,
  searchOpen,
  toolsSheetOpen,
  favoritesCount,
  recentCount,
  onNavigate,
  onOpenSearch,
  onToggleToolsSheet,
}) => {
  const { t } = useI18n();

  const isToolsActive =
    toolsSheetOpen || route.view === 'category' || route.view === 'tool';

  const items: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    active: boolean;
    badge?: number;
    capitalize?: boolean;
    to?: ActiveRoute;
    onClick: () => void;
  }[] = [
    {
      id: 'home',
      label: t('nav.home'),
      icon: Home,
      active: !searchOpen && !toolsSheetOpen && route.view === 'dashboard',
      to: { view: 'dashboard' },
      onClick: () => onNavigate({ view: 'dashboard' }),
    },
    {
      id: 'search',
      label: t('nav.searchShort'),
      icon: Search,
      active: searchOpen,
      capitalize: true,
      onClick: onOpenSearch,
    },
    {
      id: 'favorites',
      label: t('nav.favorites'),
      icon: Star,
      active: !searchOpen && !toolsSheetOpen && route.view === 'favorites',
      badge: favoritesCount > 0 ? favoritesCount : undefined,
      to: { view: 'favorites' },
      onClick: () => onNavigate({ view: 'favorites' }),
    },
    {
      id: 'recent',
      label: t('nav.recent'),
      icon: Clock,
      active: !searchOpen && !toolsSheetOpen && route.view === 'recent',
      badge: recentCount > 0 ? recentCount : undefined,
      to: { view: 'recent' },
      onClick: () => onNavigate({ view: 'recent' }),
    },
    {
      id: 'tools',
      label: t('nav.tools'),
      icon: LayoutGrid,
      active: !searchOpen && isToolsActive,
      onClick: onToggleToolsSheet,
    },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[var(--paper-2)]/95 backdrop-blur-xs border-t border-[var(--edge)] shadow-[0_-4px_18px_var(--shadow-color)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-5 px-1.5 py-1.5 gap-1">
        {items.map((item) => {
          const itemClass = `relative flex flex-col items-center justify-center gap-0.5 rounded-[10px] py-1.5 px-1 min-h-[48px] transition ${
            item.active
              ? 'bg-[var(--ink)] text-[var(--paper)] shadow-[var(--sh-sm)]'
              : 'text-[var(--ink-3)] hover:bg-[var(--surface)] hover:text-[var(--ink)]'
          }`;

          const content = (
            <>
              <span className="relative inline-flex items-center justify-center">
                <item.icon className="h-4 w-4 shrink-0" />
                {item.badge !== undefined && (
                  <span
                    className={`absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full text-[9.5px] font-bold leading-none flex items-center justify-center tabular-nums border ${
                      item.active
                        ? 'bg-[var(--yellow)] text-[#111110] border-[var(--ink)]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--edge-strong)]'
                    }`}
                  >
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </span>
              <span
                className={`max-w-full truncate text-[10.5px] font-bold leading-tight ${
                  item.capitalize ? 'capitalize' : ''
                }`}
              >
                {item.label}
              </span>
            </>
          );

          return item.to ? (
            <RouteLink
              key={item.id}
              to={item.to}
              onNavigate={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={itemClass}
            >
              {content}
            </RouteLink>
          ) : (
            <button
              key={item.id}
              type="button"
              onClick={item.onClick}
              aria-current={item.active ? 'page' : undefined}
              className={itemClass}
            >
              {content}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
