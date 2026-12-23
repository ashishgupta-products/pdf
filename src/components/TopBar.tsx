import React, { useState, useRef, useEffect } from 'react';
import {
  Globe,
  Sun,
  Moon,
  Settings,
  Menu,
  ShieldCheck,
  ArrowLeft,
  ArrowRight,
  Check,
  Coffee,
} from 'lucide-react';
import { CATEGORIES, LANGUAGES, getCategoryMeta, getToolById } from '../data/catalog';
import { BUY_ME_A_COFFEE_URL } from '../config/support';
import { useI18n } from '../i18n/I18nContext';
import { getBlogPostBySlug } from '../data/blogPosts';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import { RouteLink } from './RouteLink';
import type { ActiveRoute, ThemeMode } from '../types/jellykit';

interface TopBarProps {
  route: ActiveRoute;
  theme: ThemeMode;
  language: string;
  onToggleTheme: () => void;
  onChangeLanguage: (code: string) => void;
  onOpenSearch: () => void;
  onOpenMobileMenu: () => void;
  onNavigate: (route: ActiveRoute) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  route,
  theme,
  language,
  onToggleTheme,
  onChangeLanguage,
  onOpenSearch,
  onOpenMobileMenu,
  onNavigate,
}) => {
  const { t, tCat } = useI18n();
  const [localPopoverOpen, setLocalPopoverOpen] = useState(false);
  const [langPopoverOpen, setLangPopoverOpen] = useState(false);
  const localRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (localRef.current && !localRef.current.contains(e.target as Node)) {
        setLocalPopoverOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangPopoverOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const staticPageTitle = (() => {
    switch (route.view) {
      case 'recent':
        return t('topbar.recentFiles');
      case 'favorites':
        return t('topbar.favorites');
      case 'privacy':
        return t('nav.privacy');
      case 'settings':
        return t('nav.settings');
      case 'contact':
        return t('nav.contact');
      case 'blog':
        return route.slug ? (getBlogPostBySlug(route.slug)?.title ?? t('nav.blog')) : t('nav.blog');
      default:
        return '';
    }
  })();

  return (
    <header className="no-print sticky top-0 z-20 bg-[var(--paper)]/95 backdrop-blur-xs border-b border-[var(--edge)] px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] text-[var(--ink)]"
        >
          <Menu className="h-4 w-4" />
        </button>

        {route.view === 'dashboard' && (
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[13px] font-semibold text-[var(--ink-3)]">
              {t('topbar.dashboard')}
            </span>
            <span className="hidden sm:inline-block h-4 w-px bg-[var(--edge)]" />
            <button
              type="button"
              onClick={onOpenSearch}
              className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[var(--ink-3)] hover:text-[var(--ink)] transition"
            >
              <kbd className="kbd-chip">Ctrl</kbd>
              <kbd className="kbd-chip">K</kbd>
              <span className="ml-0.5">{t('nav.searchShort')}</span>
            </button>
          </div>
        )}

        {route.view === 'category' && (() => {
          const cat = getCategoryMeta(route.categoryId);
          const idx = Math.max(0, CATEGORIES.findIndex((c) => c.id === cat.id)) + 1;
          return (
            <div className="flex items-center gap-3 min-w-0">
              <RouteLink
                to={{ view: 'dashboard' }}
                onNavigate={() => onNavigate({ view: 'dashboard' })}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] transition"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>{t('nav.home')}</span>
              </RouteLink>
              <span className="h-4 w-px bg-[var(--edge)]" />
              <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[var(--ink-3)] truncate">
                <span className="cat-badge flex h-5 w-5 items-center justify-center rounded-[5px]">
                  <CategoryIcon categoryId={cat.id} className="h-3 w-3" />
                </span>
                <span>
                  {String(idx).padStart(2, '0')} / {CATEGORIES.length} ·{' '}
                  {tCat(cat.id, cat.shortName)}
                </span>
              </span>
            </div>
          );
        })()}

        {route.view === 'tool' && (() => {
          const t = getToolById(route.toolId);
          if (!t) return null;
          const cat = getCategoryMeta(t.category);
          return (
            <div className="flex items-center gap-3 min-w-0">
              <RouteLink
                to={{ view: 'category', categoryId: cat.id }}
                onNavigate={() => onNavigate({ view: 'category', categoryId: cat.id })}
                title={`Back to ${cat.name}`}
                className="cat-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] hover:brightness-95 transition"
              >
                <ToolIcon toolId={t.id} category={t.category} className="h-4 w-4" />
              </RouteLink>
              <div className="min-w-0 leading-tight">
                <RouteLink
                  to={{ view: 'category', categoryId: cat.id }}
                  onNavigate={() => onNavigate({ view: 'category', categoryId: cat.id })}
                  className="block text-[10px] font-bold uppercase tracking-wider text-[var(--ink-3)] hover:text-[var(--ink)]"
                >
                  {tCat(cat.id, cat.shortName)}
                </RouteLink>
                <span className="block truncate text-[16px] font-bold tracking-[-0.02em] text-[var(--ink)]">
                  {t.name}
                </span>
              </div>
            </div>
          );
        })()}

        {route.view !== 'dashboard' && route.view !== 'category' && route.view !== 'tool' && (
          <div className="flex items-center gap-3 min-w-0">
            <RouteLink
              to={{ view: 'dashboard' }}
              onNavigate={() => onNavigate({ view: 'dashboard' })}
              className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[var(--ink-2)] hover:text-[var(--ink)] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t('nav.home')}</span>
            </RouteLink>
            <span className="h-4 w-px bg-[var(--edge)]" />
            {route.view === 'blog' && route.slug && (
              <>
                <RouteLink
                  to={{ view: 'blog' }}
                  onNavigate={() => onNavigate({ view: 'blog' })}
                  className="text-[13px] font-semibold text-[var(--ink-3)] hover:text-[var(--ink)] transition hidden sm:inline"
                >
                  {t('nav.blog')}
                </RouteLink>
                <span className="text-[var(--ink-4)] hidden sm:inline">/</span>
              </>
            )}
            <span className="truncate text-[13px] font-semibold text-[var(--ink)]">
              {staticPageTitle}
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {/* Language selector */}
        <div className="relative" ref={langRef}>
          <button
            type="button"
            onClick={() => {
              setLangPopoverOpen((v) => !v);
              setLocalPopoverOpen(false);
            }}
            className="glass-pill flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12px] font-bold text-[var(--ink)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--ink-3)]" />
            <span>{language}</span>
          </button>

          {langPopoverOpen && (
            <div className="glass-elevated absolute end-0 mt-2 w-60 p-2.5 z-40">
              <div className="px-2 pb-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                {t('settings.language')}
              </div>
              <div className="grid grid-cols-2 gap-1 max-h-60 overflow-y-auto">
                {LANGUAGES.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      onChangeLanguage(lang.code);
                      setLangPopoverOpen(false);
                    }}
                    className={`flex items-center justify-between rounded-[6px] px-2 py-1.5 text-left text-xs transition ${
                      language === lang.code
                        ? 'bg-[var(--surface-2)] font-bold text-[var(--ink)]'
                        : 'text-[var(--ink-2)] hover:bg-[var(--hover)]'
                    }`}
                  >
                    <span className="truncate">{lang.nativeName}</span>
                    {language === lang.code && <Check className="h-3 w-3 shrink-0" />}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <a
          href={BUY_ME_A_COFFEE_URL}
          target="_blank"
          rel="noreferrer"
          title="Buy me a coffee"
          aria-label="Buy me a coffee"
          className="flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--yellow)] border border-[var(--edge)] shadow-[var(--sh-sm)] px-2.5 text-[12px] font-bold text-[#111110] hover:brightness-95 transition"
        >
          <Coffee className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t('topbar.support')}</span>
        </a>

        {/* Mint Local Pill (matching jellykit.site) */}
        <div className="relative" ref={localRef}>
          <button
            type="button"
            onClick={() => {
              setLocalPopoverOpen((v) => !v);
              setLangPopoverOpen(false);
            }}
            className="flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--mint)] border border-[var(--edge)] shadow-[var(--sh-sm)] px-2.5 text-[12px] font-bold text-[#111110] hover:brightness-95 transition"
          >
            <span className="h-2 w-2 rounded-full border border-[#111110]/60 bg-[#38b86d]" />
            <span>{t('topbar.local')}</span>
          </button>

          {localPopoverOpen && (
            <div className="glass-elevated absolute end-0 mt-2 w-72 p-4 z-40 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[var(--ink)]">
                <ShieldCheck className="h-4 w-4 text-[var(--success)]" />
                <span>{t('topbar.localTitle')}</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--ink-2)]">
                {t('topbar.localDesc')}
              </p>
              <button
                type="button"
                onClick={() => {
                  setLocalPopoverOpen(false);
                  onNavigate({ view: 'privacy' });
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent)] hover:underline"
              >
                <span>{t('topbar.privacyCenter')}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="glass-pill flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-2)] hover:text-[var(--ink)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>

        <RouteLink
          to={{ view: 'settings' }}
          onNavigate={() => onNavigate({ view: 'settings' })}
          title="Settings"
          aria-label="Settings"
          className="glass-pill flex h-8 w-8 items-center justify-center rounded-[8px] text-[var(--ink-2)] hover:text-[var(--ink)]"
        >
          <Settings className="h-3.5 w-3.5" />
        </RouteLink>
      </div>
    </header>
  );
};
