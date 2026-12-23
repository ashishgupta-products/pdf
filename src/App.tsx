import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { AmbientBackdrop } from './components/GlassUI';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { DashboardView } from './components/DashboardView';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getToolById } from './data/catalog';
import { pathToRoute, routeToPath } from './utils/router';
import { applyRouteSeo } from './utils/seo';
import { trackPageView } from './utils/analytics';
import { I18nProvider } from './i18n/I18nContext';
import type {
  ActiveRoute,
  DroppedPayload,
  RecentFileEntry,
  ThemeMode,
  ThemePreference,
} from './types/jellykit';

const CategoryView = lazy(() =>
  import('./components/CategoryView').then((m) => ({ default: m.CategoryView }))
);
const ToolRunner = lazy(() =>
  import('./components/ToolRunner').then((m) => ({ default: m.ToolRunner }))
);
const SpotlightModal = lazy(() =>
  import('./components/SpotlightModal').then((m) => ({ default: m.SpotlightModal }))
);
const MobileToolsSheet = lazy(() =>
  import('./components/MobileToolsSheet').then((m) => ({ default: m.MobileToolsSheet }))
);
const RecentFilesPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.RecentFilesPage }))
);
const FavoritesPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.FavoritesPage }))
);
const BlogPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.BlogPage }))
);
const PrivacyPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.PrivacyPage }))
);
const SettingsPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.SettingsPage }))
);
const ContactPage = lazy(() =>
  import('./components/StaticPages').then((m) => ({ default: m.ContactPage }))
);

export function App() {
  const [themePref, setThemePref] = useLocalStorage<ThemePreference>('jellykit-theme', 'light');
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );
  const [language, setLanguage] = useLocalStorage<string>('jellykit-lang', 'EN');
  const [favorites, setFavorites] = useLocalStorage<string[]>('jellykit-favorites', [
    'photo-editor',
    'json-formatter',
  ]);
  const [recentFiles, setRecentFiles] = useLocalStorage<RecentFileEntry[]>(
    'jellykit-recent',
    []
  );
  const [trackRecent, setTrackRecent] = useLocalStorage<boolean>('jellykit-track-recent', true);
  const [keepFileCopies, setKeepFileCopies] = useLocalStorage<boolean>('jellykit-keep-copies', false);
  const [recentToolIds, setRecentToolIds] = useLocalStorage<string[]>('jellykit-recent-tools', []);
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    'jellykit-sidebar-collapsed',
    false
  );

  const [route, setRoute] = useState<ActiveRoute>(() =>
    pathToRoute(window.location.pathname, window.location.search)
  );
  const [returnRoute, setReturnRoute] = useState<ActiveRoute>({ view: 'dashboard' });
  const [toolPayload, setToolPayload] = useState<DroppedPayload | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [toolsSheetOpen, setToolsSheetOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Listen to OS color-scheme changes for 'system' theme preference
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: ThemeMode =
    themePref === 'system' ? (systemDark ? 'dark' : 'light') : themePref;

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  // Sync document SEO metadata, JSON-LD & record lightweight session-deduped page views
  useEffect(() => {
    applyRouteSeo(route);
    trackPageView(routeToPath(route));
  }, [route]);

  useEffect(() => {
    const targetPath = routeToPath(route);
    if (window.location.pathname + window.location.search !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
    const onPopState = () => {
      setToolPayload(undefined);
      setRoute(pathToRoute(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Ctrl+K / Cmd+K and '/' Spotlight shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName?.toLowerCase();
        if (
          tag === 'input' ||
          tag === 'textarea' ||
          tag === 'select' ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setThemePref]);

  const toggleFavorite = useCallback(
    (toolId: string) => {
      setFavorites((prev) =>
        prev.includes(toolId) ? prev.filter((id) => id !== toolId) : [...prev, toolId]
      );
    },
    [setFavorites]
  );

  const recordFile = useCallback(
    (file: File, toolId: string, toolName: string) => {
      if (!trackRecent) return;
      const entry: RecentFileEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name,
        size: file.size,
        type: file.type,
        toolId,
        toolName,
        timestamp: Date.now(),
      };
      setRecentFiles((prev) => [entry, ...prev].slice(0, 20));
    },
    [trackRecent, setRecentFiles]
  );

  const openTool = useCallback(
    (toolId: string, payload?: DroppedPayload) => {
      setToolsSheetOpen(false);
      setRecentToolIds((prev) => [toolId, ...prev.filter((id) => id !== toolId)].slice(0, 30));
      setToolPayload(payload);
      if (route.view !== 'tool') {
        setReturnRoute(route);
      }
      const next: ActiveRoute = { view: 'tool', toolId };
      setRoute(next);
      const nextPath = routeToPath(next);
      if (window.location.pathname + window.location.search !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route, setRecentToolIds]
  );

  const eraseAllLocalData = useCallback(() => {
    setFavorites([]);
    setRecentFiles([]);
    setRecentToolIds([]);
    setTrackRecent(true);
    setKeepFileCopies(false);
    setSidebarCollapsed(false);
    setThemePref('light');
    setLanguage('EN');
  }, [
    setFavorites,
    setRecentFiles,
    setRecentToolIds,
    setTrackRecent,
    setKeepFileCopies,
    setSidebarCollapsed,
    setThemePref,
    setLanguage,
  ]);

  const navigate = useCallback((next: ActiveRoute) => {
    setToolsSheetOpen(false);
    setToolPayload(undefined);
    setRoute(next);
    if (next.view !== 'tool') {
      setReturnRoute(next);
    }
    const nextPath = routeToPath(next);
    if (window.location.pathname + window.location.search !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const activeCategoryId =
    route.view === 'category'
      ? route.categoryId
      : route.view === 'tool'
        ? getToolById(route.toolId)?.category
        : undefined;

  return (
    <I18nProvider language={language} setLanguage={setLanguage}>
    <div className="min-h-screen flex text-[var(--text-primary)]">
      <AmbientBackdrop />

      <Sidebar
        route={route}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        favoritesCount={favorites.length}
        recentCount={recentFiles.length}
        onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onNavigate={navigate}
        onOpenSearch={() => setSearchOpen(true)}
      />

      <div
        data-cat={activeCategoryId}
        className="flex-1 min-w-0 flex flex-col min-h-screen cat-page-wash transition-colors duration-200"
      >
        <TopBar
          route={route}
          theme={resolvedTheme}
          language={language}
          onToggleTheme={toggleTheme}
          onChangeLanguage={setLanguage}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
        />

        <main className="flex-1 pb-20 lg:pb-0">
          {route.view === 'dashboard' && (
            <DashboardView
              favorites={favorites}
              recentFiles={recentFiles}
              onToggleFavorite={toggleFavorite}
              onClearRecent={() => setRecentFiles([])}
              onOpenTool={openTool}
              onNavigate={navigate}
            />
          )}

          {route.view !== 'dashboard' && (
            <Suspense
              fallback={
                <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 font-mono text-xs text-[var(--ink-3)]">
                  Loading view…
                </div>
              }
            >
              {route.view === 'category' && (
                <CategoryView
                  categoryId={route.categoryId}
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                  onOpenTool={(id) => openTool(id)}
                  onNavigateCategory={(catId) => navigate({ view: 'category', categoryId: catId })}
                  onBack={() => navigate(returnRoute)}
                />
              )}

              {route.view === 'tool' && (
                <ToolRunner
                  toolId={route.toolId}
                  payload={toolPayload}
                  isFavorite={favorites.includes(route.toolId)}
                  onToggleFavorite={toggleFavorite}
                  onRecordFile={recordFile}
                  onOpenTool={(id) => openTool(id)}
                  onBack={() => navigate(returnRoute)}
                />
              )}

              {route.view === 'blog' && (
                <BlogPage
                  slug={route.slug}
                  onNavigate={navigate}
                  onOpenTool={(id) => openTool(id)}
                  onBack={() =>
                    navigate(returnRoute.view === 'blog' ? { view: 'dashboard' } : returnRoute)
                  }
                />
              )}

              {route.view === 'recent' && (
                <RecentFilesPage
                  recentFiles={recentFiles}
                  onClear={() => setRecentFiles([])}
                  onOpenTool={(id) => openTool(id)}
                  onBack={() => navigate(returnRoute)}
                />
              )}

              {route.view === 'favorites' && (
                <FavoritesPage
                  favorites={favorites}
                  onToggleFavorite={toggleFavorite}
                  onOpenTool={(id) => openTool(id)}
                  onBack={() => navigate(returnRoute)}
                />
              )}

              {route.view === 'privacy' && (
                <PrivacyPage
                  recentCount={recentFiles.length}
                  favoritesCount={favorites.length}
                  trackRecent={trackRecent}
                  keepFileCopies={keepFileCopies}
                  onOpenSettings={() => navigate({ view: 'settings' })}
                  onOpenContact={() => navigate({ view: 'contact' })}
                  onEraseLocalData={eraseAllLocalData}
                  onBack={() => navigate({ view: 'dashboard' })}
                />
              )}

              {route.view === 'settings' && (
                <SettingsPage
                  themePref={themePref}
                  language={language}
                  trackRecent={trackRecent}
                  keepFileCopies={keepFileCopies}
                  sidebarCollapsed={sidebarCollapsed}
                  recentCount={recentFiles.length}
                  recentToolsCount={recentToolIds.length}
                  onChangeThemePref={setThemePref}
                  onChangeLanguage={setLanguage}
                  onToggleTrackRecent={() => setTrackRecent((v) => !v)}
                  onClearRecent={() => setRecentFiles([])}
                  onToggleKeepFileCopies={() => setKeepFileCopies((v) => !v)}
                  onToggleSidebar={() => setSidebarCollapsed((v) => !v)}
                  onClearToolHistory={() => setRecentToolIds([])}
                  onResetWorkspace={eraseAllLocalData}
                  onOpenRecent={() => navigate({ view: 'recent' })}
                  onOpenPrivacy={() => navigate({ view: 'privacy' })}
                  onBack={() => navigate({ view: 'dashboard' })}
                />
              )}

              {route.view === 'contact' && (
                <ContactPage
                  subject={route.subject}
                  onNavigate={navigate}
                  onBack={() => navigate({ view: 'dashboard' })}
                />
              )}
            </Suspense>
          )}
        </main>
      </div>

      <MobileBottomNav
        route={route}
        searchOpen={searchOpen}
        toolsSheetOpen={toolsSheetOpen}
        favoritesCount={favorites.length}
        recentCount={recentFiles.length}
        onNavigate={navigate}
        onOpenSearch={() => {
          setToolsSheetOpen(false);
          setSearchOpen(true);
        }}
        onToggleToolsSheet={() => {
          setMobileMenuOpen(false);
          setToolsSheetOpen((v) => !v);
        }}
      />

      {(toolsSheetOpen || searchOpen) && (
        <Suspense fallback={null}>
          {toolsSheetOpen && (
            <MobileToolsSheet
              open={toolsSheetOpen}
              route={route}
              onClose={() => setToolsSheetOpen(false)}
              onNavigate={navigate}
              onOpenSearch={() => setSearchOpen(true)}
            />
          )}

          {searchOpen && (
            <SpotlightModal
              open={searchOpen}
              recentToolIds={recentToolIds}
              favorites={favorites}
              onClose={() => setSearchOpen(false)}
              onSelectTool={(id) => openTool(id)}
              onNavigate={navigate}
            />
          )}
        </Suspense>
      )}
    </div>
    </I18nProvider>
  );
}

export default App;
