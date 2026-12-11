import React, { useState, useRef, useEffect } from 'react';
import {
  Search,
  Globe,
  Sun,
  Moon,
  Settings,
  Menu,
  ShieldCheck,
  ArrowRight,
  Check,
} from 'lucide-react';
import { LANGUAGES, getCategoryMeta, getToolById } from '../data/catalog';
import { getBlogPostBySlug } from '../data/blogPosts';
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

  const breadcrumbLabel = (() => {
    switch (route.view) {
      case 'dashboard':
        return 'WORKBENCH';
      case 'category':
        return getCategoryMeta(route.categoryId).name.toUpperCase();
      case 'tool':
        return (getToolById(route.toolId)?.name ?? 'TOOL').toUpperCase();
      case 'blog':
        return route.slug
          ? (getBlogPostBySlug(route.slug)?.title ?? 'BLOG').toUpperCase()
          : 'BLOG';
      case 'recent':
        return 'RECENT FILES';
      case 'favorites':
        return 'YOUR TOOLS';
      case 'privacy':
        return 'PRIVACY';
      case 'settings':
        return 'SETTINGS';
      case 'contact':
        return 'CONTACT';
    }
  })();

  return (
    <header className="sticky top-0 z-20 glass-chrome border-b px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
      {(route.view === 'category' || route.view === 'tool') && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] bg-[var(--cat)]"
        />
      )}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden glass-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[var(--text-primary)]"
        >
          <Menu className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2 min-w-0 font-mono text-xs">
          {route.view !== 'dashboard' && (
            <>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'dashboard' })}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition hidden sm:inline"
              >
                HOME
              </button>
              <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
            </>
          )}
          {route.view === 'category' && (
            <span className="cat-badge rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide">
              {getCategoryMeta(route.categoryId).shortName}
            </span>
          )}
          {route.view === 'tool' && (() => {
            const t = getToolById(route.toolId);
            if (!t) return null;
            const cat = getCategoryMeta(t.category);
            return (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate({ view: 'category', categoryId: cat.id })}
                  className="cat-badge rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide hover:brightness-95 transition hidden sm:inline-flex"
                >
                  {cat.shortName}
                </button>
                <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
              </>
            );
          })()}
          {route.view === 'blog' && route.slug && (
            <>
              <button
                type="button"
                onClick={() => onNavigate({ view: 'blog' })}
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] transition hidden sm:inline"
              >
                BLOG
              </button>
              <span className="text-[var(--text-muted)] hidden sm:inline">/</span>
            </>
          )}
          <span className="truncate font-semibold tracking-wide text-[var(--text-primary)]">
            {breadcrumbLabel}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenSearch}
          className="glass-pill hidden md:flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
          <span>Search</span>
          <kbd className="rounded border border-[var(--border-plate)] bg-[var(--surface-well)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
            Ctrl K
          </kbd>
        </button>

        <div className="relative" ref={langRef}>
          <button
            type="button"
            onClick={() => {
              setLangPopoverOpen((v) => !v);
              setLocalPopoverOpen(false);
            }}
            className="glass-pill flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]"
          >
            <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>{language}</span>
          </button>

          {langPopoverOpen && (
            <div className="glass-elevated absolute right-0 mt-2 w-60 rounded-lg p-2.5 z-40">
              <div className="px-2 pb-1.5 font-mono text-[10px] uppercase tracking-wider text-[var(--text-muted)]">
                Locale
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
                    className={`flex items-center justify-between rounded px-2 py-1.5 text-left text-xs transition ${
                      language === lang.code
                        ? 'bg-[var(--surface-well)] font-semibold text-[var(--accent)]'
                        : 'text-[var(--text-secondary)] hover:bg-black/5 dark:hover:bg-white/6'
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

        <div className="relative" ref={localRef}>
          <button
            type="button"
            onClick={() => {
              setLocalPopoverOpen((v) => !v);
              setLangPopoverOpen(false);
            }}
            className="glass-pill flex items-center gap-2 rounded-md px-2.5 py-1.5 font-mono text-[11px] font-semibold text-[var(--text-primary)]"
          >
            <span className="h-2 w-2 rounded-full bg-[var(--led-green)] shadow-2xs" />
            <span>LOCAL</span>
          </button>

          {localPopoverOpen && (
            <div className="glass-elevated absolute right-0 mt-2 w-72 rounded-lg p-4 z-40 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                <ShieldCheck className="h-4 w-4 text-[var(--led-green)]" />
                <span>Local execution active</span>
              </div>
              <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
                All tools run directly in browser memory via Canvas, pdf-lib, JSZip, and Web
                Crypto. Files never leave this machine.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLocalPopoverOpen(false);
                  onNavigate({ view: 'privacy' });
                }}
                className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-[var(--accent)] hover:underline"
              >
                <span>READ SPEC</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to light aluminum' : 'Switch to dark aluminum'}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="glass-pill flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          {theme === 'dark' ? (
            <Sun className="h-3.5 w-3.5" />
          ) : (
            <Moon className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigate({ view: 'settings' })}
          title="Settings"
          aria-label="Settings"
          className="glass-pill flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <Settings className="h-3.5 w-3.5" />
        </button>
      </div>
    </header>
  );
};
