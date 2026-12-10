import { useState, useEffect, useCallback } from 'react';
import { AmbientBackdrop } from './components/GlassUI';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { SpotlightModal } from './components/SpotlightModal';
import { DashboardView } from './components/DashboardView';
import { CategoryView } from './components/CategoryView';
import { ToolRunner } from './components/ToolRunner';
import {
  RecentFilesPage,
  FavoritesPage,
  PrivacyPage,
  SettingsPage,
  ContactPage,
} from './components/StaticPages';
import { useLocalStorage } from './hooks/useLocalStorage';
import { getRouteTitle, pathToRoute, routeToPath } from './utils/router';
import type {
  ActiveRoute,
  DroppedPayload,
  RecentFileEntry,
  ThemeMode,
} from './types/jellykit';

export function App() {
  const [theme, setTheme] = useLocalStorage<ThemeMode>('jellykit-theme', 'light');
  const [language, setLanguage] = useLocalStorage<string>('jellykit-lang', 'EN');
  const [favorites, setFavorites] = useLocalStorage<string[]>('jellykit-favorites', [
    'photo-editor',
    'json-formatter',
  ]);
  const [recentFiles, setRecentFiles] = useLocalStorage<RecentFileEntry[]>(
    'jellykit-recent',
    []
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useLocalStorage<boolean>(
    'jellykit-sidebar-collapsed',
    false
  );

  const [route, setRoute] = useState<ActiveRoute>(() =>
    pathToRoute(window.location.pathname)
  );
  const [returnRoute, setReturnRoute] = useState<ActiveRoute>({ view: 'dashboard' });
  const [toolPayload, setToolPayload] = useState<DroppedPayload | undefined>(undefined);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  // Sync theme class on document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  // Sync document title & browser Back/Forward history
  useEffect(() => {
    document.title = getRouteTitle(route);
  }, [route]);

  useEffect(() => {
    const targetPath = routeToPath(route);
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
    const onPopState = () => {
      setToolPayload(undefined);
      setRoute(pathToRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Global Ctrl+K / Cmd+K Spotlight shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, [setTheme]);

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
    [setRecentFiles]
  );

  const openTool = useCallback(
    (toolId: string, payload?: DroppedPayload) => {
      setToolPayload(payload);
      if (route.view !== 'tool') {
        setReturnRoute(route);
      }
      const next: ActiveRoute = { view: 'tool', toolId };
      setRoute(next);
      const nextPath = routeToPath(next);
      if (window.location.pathname !== nextPath) {
        window.history.pushState(null, '', nextPath);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [route]
  );

  const navigate = useCallback((next: ActiveRoute) => {
    setToolPayload(undefined);
    setRoute(next);
    if (next.view !== 'tool') {
      setReturnRoute(next);
    }
    const nextPath = routeToPath(next);
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, '', nextPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  return (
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

      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        <TopBar
          route={route}
          theme={theme}
          language={language}
          onToggleTheme={toggleTheme}
          onChangeLanguage={setLanguage}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
        />

        <main className="flex-1">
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

          {route.view === 'category' && (
            <CategoryView
              categoryId={route.categoryId}
              favorites={favorites}
              onToggleFavorite={toggleFavorite}
              onOpenTool={(id) => openTool(id)}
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
            <PrivacyPage onBack={() => navigate({ view: 'dashboard' })} />
          )}

          {route.view === 'settings' && (
            <SettingsPage
              theme={theme}
              language={language}
              onToggleTheme={toggleTheme}
              onChangeLanguage={setLanguage}
              onResetWorkspace={() => {
                setFavorites([]);
                setRecentFiles([]);
              }}
              onBack={() => navigate({ view: 'dashboard' })}
            />
          )}

          {route.view === 'contact' && (
            <ContactPage onBack={() => navigate({ view: 'dashboard' })} />
          )}
        </main>
      </div>

      <SpotlightModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelectTool={(id) => openTool(id)}
      />
    </div>
  );
}

export default App;
