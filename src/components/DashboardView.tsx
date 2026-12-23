import React, { useState } from 'react';
import {
  ArrowRight,
  Coffee,
  Star,
  Clock,
  ShieldCheck,
  WifiOff,
  Lock,
  Cpu,
  Trash2,
  Sparkles,
  Mail,
  ExternalLink,
} from 'lucide-react';
import { CATEGORIES, TOOLS, formatBytes, getCategoryMeta } from '../data/catalog';
import { BUY_ME_A_COFFEE_URL } from '../config/support';
import {
  buildSponsorHref,
  getActiveSponsorForSlot,
  getActiveSponsors,
  getSponsorAccentClass,
  getSponsorHostname,
  type SponsorAccent,
  type SponsorEntry,
} from '../config/sponsors';
import { useSponsors } from '../hooks/useSponsors';
import { trackSponsorClick } from '../utils/analytics';
import { useI18n } from '../i18n/I18nContext';
import { CategoryIcon } from './GlassUI';
import { ToolIcon } from './ToolIcons';
import { UniversalDrop } from './UniversalDrop';
import { RouteLink } from './RouteLink';
import type {
  ActiveRoute,
  CategoryId,
  DroppedPayload,
  RecentFileEntry,
} from '../types/jellykit';

interface DashboardViewProps {
  favorites: string[];
  recentFiles: RecentFileEntry[];
  onToggleFavorite: (toolId: string) => void;
  onClearRecent: () => void;
  onOpenTool: (toolId: string, payload?: DroppedPayload) => void;
  onNavigate: (route: ActiveRoute) => void;
}

const SHOWCASE_ORDER: { num: string; id: CategoryId }[] = [
  { num: '01', id: 'images' },
  { num: '02', id: 'pdf' },
  { num: '03', id: 'data' },
  { num: '04', id: 'developer' },
  { num: '05', id: 'text' },
  { num: '06', id: 'design' },
  { num: '07', id: 'files' },
  { num: '08', id: 'utilities' },
  { num: '09', id: 'business' },
  { num: '10', id: 'social' },
  { num: '11', id: 'media' },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  favorites,
  recentFiles,
  onToggleFavorite,
  onClearRecent,
  onOpenTool,
  onNavigate,
}) => {
  const { t, tCat } = useI18n();
  const quickActions = TOOLS.filter((tItem) => tItem.quickAction);
  const mostUsed = TOOLS.filter((t) => t.mostUsedRank !== undefined).sort(
    (a, b) => (a.mostUsedRank ?? 99) - (b.mostUsedRank ?? 99)
  );
  const directoryCategories = CATEGORIES.filter((c) => c.showInDirectory);
  const favoriteTools = TOOLS.filter((t) => favorites.includes(t.id));
  const securityTools = TOOLS.filter((t) => t.category === 'security');
  const [showAllShowcases, setShowAllShowcases] = useState(false);
  const sponsors = useSponsors();
  const poweredByPartner = getActiveSponsorForSlot('powered-by', sponsors);
  const activeSponsors = getActiveSponsors(sponsors);
  const DEFAULT_ACCENTS: SponsorAccent[] = ['yellow', 'blue', 'coral', 'mint', 'lavender'];
  const sponsorCards: {
    key: string;
    placeholderSubtitle: string;
    defaultAccent: SponsorAccent;
    entry: SponsorEntry | null;
  }[] =
    activeSponsors.length >= 2
      ? activeSponsors.map((entry, idx) => ({
          key: `${entry.id}-${idx}`,
          placeholderSubtitle: t('partner.sponsoredBy'),
          defaultAccent: DEFAULT_ACCENTS[idx % DEFAULT_ACCENTS.length],
          entry,
        }))
      : [
          {
            key: activeSponsors[0]?.id ?? 'slot-1',
            placeholderSubtitle: t('partner.sponsoredBy'),
            defaultAccent: 'yellow',
            entry: activeSponsors[0] ?? null,
          },
          {
            key: 'slot-2',
            placeholderSubtitle: t('partner.sponsoredBy'),
            defaultAccent: 'blue',
            entry: null,
          },
        ];

  return (
    <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      {/* COMPACT HERO HEADER */}
      <section className="space-y-5">
        <div className="space-y-2.5 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--surface)] px-2.5 py-0.5 font-semibold text-[var(--ink-2)] shadow-[var(--sh-sm)]">
              <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
              <span>{t('hero.localBadge')}</span>
            </span>
            <span className="inline-flex items-center rounded-full border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-0.5 font-semibold text-[var(--ink-2)]">
              {t('hero.toolsCount', { count: TOOLS.length })}
            </span>
          </div>

          <h1 className="text-[32px] sm:text-[42px] font-extrabold leading-[1.02] tracking-[-0.035em] text-[var(--ink)]">
            {t('hero.titlePrefix')}{' '}
            <span className="inline-block rounded-[9px] bg-[var(--yellow)] border border-[var(--edge)] px-2.5 py-0.5 text-[#111110] shadow-[var(--sh-sm)]">
              {t('hero.titleHighlight')}
            </span>
          </h1>

          <p className="text-[14px] leading-snug text-[var(--ink-2)]">
            {t('hero.subtitle')}
          </p>
        </div>

        {/* DROP ANYTHING (LEFT) + COMBINED POWERED BY & SPONSORED BY (RIGHT) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
          <div className="lg:col-span-7">
            <UniversalDrop onDetectAndLaunch={(toolId, payload) => onOpenTool(toolId, payload)} />
          </div>

          <aside className="lg:col-span-5 glass-panel p-4 sm:p-5 flex flex-col justify-between gap-4">
            {/* POWERED BY */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--edge)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                  <Cpu className="h-3 w-3 text-[var(--ink-2)]" />
                  <span>{t('partner.poweredBy')}</span>
                </span>
                <span className="text-[11px] font-semibold text-[var(--ink-3)]">
                  {poweredByPartner?.badge ?? t('partner.partnerBadge')}
                </span>
              </div>

              {poweredByPartner ? (
                <a
                  href={buildSponsorHref(poweredByPartner)}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  onClick={() => trackSponsorClick(poweredByPartner)}
                  className="rounded-[10px] border border-[var(--edge-strong)] bg-[var(--paper)] hover:bg-[var(--surface-2)] px-3.5 py-2.5 flex items-center justify-between gap-3 transition group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <SponsorBadge
                      name={poweredByPartner.name}
                      logoUrl={poweredByPartner.logoUrl}
                      accent={poweredByPartner.accent ?? 'surface'}
                      sizeClass="h-8 w-8 rounded-[8px]"
                    />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-extrabold text-[var(--ink)] leading-tight group-hover:underline">
                        {poweredByPartner.name}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-3)]">
                        {poweredByPartner.tagline}
                      </div>
                    </div>
                  </div>
                  <span className="glass-pill shrink-0 inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink)]">
                    <span>{poweredByPartner.ctaLabel ?? 'Visit'}</span>
                    <ExternalLink className="h-3 w-3" />
                  </span>
                </a>
              ) : (
                <div className="rounded-[10px] border border-dashed border-[var(--edge-strong)] bg-[var(--paper)] px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--surface)] border border-[var(--edge)] text-[var(--ink)] shadow-[var(--sh-sm)]">
                      <Cpu className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-[13px] font-extrabold text-[var(--ink)] leading-tight">
                        {t('partner.yourBrand')}
                      </div>
                      <div className="truncate text-[11px] text-[var(--ink-3)]">
                        {t('partner.featuredPartner')}
                      </div>
                    </div>
                  </div>
                  <RouteLink
                    to={{ view: 'contact', subject: 'sponsorship' }}
                    onNavigate={() => onNavigate({ view: 'contact', subject: 'sponsorship' })}
                    className="glass-pill shrink-0 rounded-[8px] px-2.5 py-1.5 text-[11.5px] font-bold text-[var(--ink)]"
                  >
                    {t('partner.partnerBtn')}
                  </RouteLink>
                </div>
              )}
            </div>

            <div className="border-t border-[var(--line-soft)]" />

            {/* SPONSORED BY — 2 CARDS SIDE BY SIDE */}
            <div className="space-y-2.5 flex-1 flex flex-col justify-between">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--surface-2)] border border-[var(--edge)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[var(--ink-2)]">
                    <Sparkles className="h-3 w-3 text-[var(--ink-2)]" />
                    <span>{t('partner.sponsoredBy')}</span>
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--ink-3)]">
                    {t('partner.adFree')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {sponsorCards.map((slot, idx) => {
                    const spanFull =
                      sponsorCards.length >= 3 &&
                      sponsorCards.length % 2 === 1 &&
                      idx === sponsorCards.length - 1;
                    const spanClass = spanFull ? 'sm:col-span-2' : '';

                    return slot.entry ? (
                      <a
                        key={slot.key}
                        href={buildSponsorHref(slot.entry)}
                        target="_blank"
                        rel="noopener noreferrer sponsored"
                        onClick={() => trackSponsorClick(slot.entry!)}
                        className={`rounded-[10px] border border-[var(--edge-strong)] bg-[var(--paper)] hover:bg-[var(--surface-2)] p-3 text-left transition space-y-2 group ${spanClass}`}
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <SponsorBadge
                              name={slot.entry.name}
                              logoUrl={slot.entry.logoUrl}
                              accent={slot.entry.accent ?? slot.defaultAccent}
                              sizeClass="h-7 w-7 rounded-[7px]"
                            />
                            <div className="min-w-0">
                              <div className="truncate text-[12.5px] font-extrabold text-[var(--ink)] leading-tight group-hover:underline">
                                {slot.entry.name}
                              </div>
                              <div className="truncate text-[11px] font-medium text-[var(--ink-3)]">
                                {slot.entry.badge || getSponsorHostname(slot.entry.url)}
                              </div>
                            </div>
                          </div>
                          <ExternalLink className="h-3 w-3 shrink-0 text-[var(--ink-3)] opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <div className="line-clamp-2 text-[11px] leading-snug text-[var(--ink-2)]">
                          {slot.entry.tagline}
                        </div>
                      </a>
                    ) : (
                      <RouteLink
                        key={slot.key}
                        to={{ view: 'contact', subject: 'sponsorship' }}
                        onNavigate={() => onNavigate({ view: 'contact', subject: 'sponsorship' })}
                        className={`rounded-[10px] border border-dashed border-[var(--edge-strong)] bg-[var(--paper)] hover:bg-[var(--surface-2)] p-3 text-left transition space-y-2 group ${spanClass}`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <div
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] border border-[var(--edge)] shadow-[var(--sh-sm)] ${getSponsorAccentClass(slot.defaultAccent)}`}
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                          </div>
                          <div className="min-w-0">
                            <div className="truncate text-[12.5px] font-extrabold text-[var(--ink)] leading-tight group-hover:underline">
                              {t('partner.yourBrand')}
                            </div>
                            <div className="truncate text-[11px] font-medium text-[var(--ink-3)]">
                              {slot.placeholderSubtitle}
                            </div>
                          </div>
                        </div>
                        <div className="text-[11px] leading-snug text-[var(--ink-2)]">
                          {t('partner.reachUsers')}
                        </div>
                      </RouteLink>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <RouteLink
                  to={{ view: 'contact', subject: 'sponsorship' }}
                  onNavigate={() => onNavigate({ view: 'contact', subject: 'sponsorship' })}
                  className="hw-primary flex-1 inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[12.5px] font-extrabold"
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>{t('partner.sponsorCta')}</span>
                </RouteLink>
                <a
                  href={BUY_ME_A_COFFEE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="glass-pill inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] px-3 text-[12.5px] font-bold text-[var(--ink)]"
                >
                  <Coffee className="h-3.5 w-3.5" />
                  <span>{t('partner.supportBtn')}</span>
                </a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      {/* QUICK ACTIONS */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="text-[22px] sm:text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)] shrink-0">
            {t('dash.quickActions')}
          </h2>
          <div className="h-px flex-1 bg-[var(--line-soft)]" />
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {quickActions.map((tool) => (
            <RouteLink
              key={tool.id}
              data-cat={tool.category}
              to={{ view: 'tool', toolId: tool.id }}
              onNavigate={() => onOpenTool(tool.id)}
              className="glass-pill glass-interactive min-h-[60px] rounded-[10px] p-2.5 pr-3 text-left flex items-center gap-2.5 min-w-0 group"
            >
              <span className="cat-badge flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px]">
                <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
              </span>
              <span className="text-[13px] font-bold text-[var(--ink)] leading-tight group-hover:underline">
                {tool.name}
              </span>
            </RouteLink>
          ))}
        </div>
      </section>

      {/* WORKSPACE: Recent Files & Your Tools */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--ink-3)]" />
              <h2 className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]">
                {t('dash.recentFiles')}
              </h2>
            </div>
            <div className="flex items-center gap-3">
              {recentFiles.length > 0 && (
                <button
                  type="button"
                  onClick={onClearRecent}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--ink-3)] hover:text-[var(--ink)] transition"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>{t('dash.clear')}</span>
                </button>
              )}
              <RouteLink
                to={{ view: 'recent' }}
                onNavigate={() => onNavigate({ view: 'recent' })}
                className="text-xs font-bold text-[var(--accent)] hover:underline"
              >
                {t('dash.all')} →
              </RouteLink>
            </div>
          </div>

          {recentFiles.length === 0 ? (
            <div className="empty-dashed-card rounded-[14px] p-6 text-center space-y-1">
              <p className="text-[13px] font-bold text-[var(--ink-2)]">{t('dash.nothingHere')}</p>
              <p className="text-xs text-[var(--ink-3)]">
                {t('dash.recentEmptyHint')}
              </p>
            </div>
          ) : (
            <div className="glass-panel overflow-hidden hairline-divide">
              {recentFiles.slice(0, 4).map((entry) => (
                <RouteLink
                  key={entry.id}
                  to={{ view: 'tool', toolId: entry.toolId }}
                  onNavigate={() => onOpenTool(entry.toolId)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--hover)] transition"
                >
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-[var(--ink)]">
                      {entry.name}
                    </div>
                    <div className="text-[11.5px] text-[var(--ink-3)]">
                      {entry.toolName} · {formatBytes(entry.size)}
                    </div>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-3)]" />
                </RouteLink>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Star className="h-4 w-4 text-[var(--ink-3)]" />
              <h2 className="text-[20px] font-extrabold tracking-[-0.025em] text-[var(--ink)]">
                {t('dash.yourTools')}
              </h2>
            </div>
            <RouteLink
              to={{ view: 'favorites' }}
              onNavigate={() => onNavigate({ view: 'favorites' })}
              className="text-xs font-bold text-[var(--accent)] hover:underline"
            >
              {t('dash.manage')} →
            </RouteLink>
          </div>

          {favoriteTools.length === 0 ? (
            <div className="empty-dashed-card rounded-[14px] p-6 text-center space-y-1">
              <p className="text-[13px] font-bold text-[var(--ink-2)]">{t('dash.pinFavorites')}</p>
              <p className="text-xs text-[var(--ink-3)]">
                {t('dash.pinFavoritesHint')}
              </p>
            </div>
          ) : (
            <div className="glass-panel overflow-hidden hairline-divide">
              {favoriteTools.slice(0, 4).map((tool) => {
                const cat = getCategoryMeta(tool.category);
                return (
                  <div
                    key={tool.id}
                    data-cat={tool.category}
                    className="flex items-center justify-between gap-2 px-4 py-3"
                  >
                    <RouteLink
                      to={{ view: 'tool', toolId: tool.id }}
                      onNavigate={() => onOpenTool(tool.id)}
                      className="flex items-center gap-3 min-w-0 flex-1 text-left group"
                    >
                      <span className="cat-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px]">
                        <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-[13px] font-bold text-[var(--ink)] group-hover:underline">
                        {tool.name}
                      </span>
                      <span className="text-[11px] font-medium text-[var(--ink-3)]">
                        · {cat.shortName}
                      </span>
                    </RouteLink>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(tool.id)}
                      aria-label={`Remove ${tool.name} from favorites`}
                      className="text-[var(--ink)] hover:opacity-75 transition p-1"
                    >
                      <Star className="h-3.5 w-3.5 fill-[var(--yellow)] text-[var(--ink)]" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* MOST USED */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-4 space-y-2 lg:sticky lg:top-20">
          <span className="inline-flex items-center rounded-full bg-[var(--surface)] border border-[var(--edge)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink-2)] shadow-[var(--sh-sm)]">
            {t('dash.topCount', { count: mostUsed.length })}
          </span>
          <h2 className="text-[28px] sm:text-[32px] font-extrabold leading-none tracking-[-0.035em] text-[var(--ink)]">
            {t('dash.mostUsed')}
          </h2>
          <p className="text-[13px] text-[var(--ink-3)] leading-relaxed">
            {t('dash.mostUsedDesc')}
          </p>
        </div>

        <ol className="lg:col-span-8 glass-panel p-2 grid grid-cols-1 sm:grid-cols-2 gap-x-2">
          {mostUsed.map((tool, index) => {
            const cat = getCategoryMeta(tool.category);
            return (
              <li key={tool.id} data-cat={tool.category}>
                <RouteLink
                  to={{ view: 'tool', toolId: tool.id }}
                  onNavigate={() => onOpenTool(tool.id)}
                  className="flex w-full items-center justify-between gap-2 border-b border-[var(--line-soft)] px-2.5 py-2.5 text-left hover:bg-[var(--hover)] rounded-[8px] transition group min-w-0"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono text-[11px] font-bold tabular-nums text-[var(--ink-3)] w-5 shrink-0">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="cat-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px]">
                      <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                    </span>
                    <span className="truncate text-[13px] font-bold text-[var(--ink)] group-hover:underline">
                      {tool.name}
                    </span>
                  </div>
                  <span className="shrink-0 text-[11px] font-medium text-[var(--ink-3)]">
                    {cat.shortName}
                  </span>
                </RouteLink>
              </li>
            );
          })}
        </ol>
      </section>

      {/* BROWSE ALL TOOLS */}
      <section className="space-y-4">
        <div className="flex items-center gap-4">
          <h2 className="text-[22px] sm:text-[24px] font-extrabold leading-none tracking-[-0.03em] text-[var(--ink)] shrink-0">
            {t('dash.browseTools', { count: TOOLS.length })}
          </h2>
          <div className="h-px flex-1 bg-[var(--line-soft)]" />
          <span className="text-[12px] font-bold text-[var(--ink-3)] shrink-0">
            {t('dash.categoriesCount', { count: directoryCategories.length })}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2.5">
          {directoryCategories.map((cat) => (
            <RouteLink
              key={cat.id}
              data-cat={cat.id}
              to={{ view: 'category', categoryId: cat.id }}
              onNavigate={() => onNavigate({ view: 'category', categoryId: cat.id })}
              className="glass-panel glass-interactive rounded-[14px] p-3.5 text-left space-y-3 group block"
            >
              <div className="flex items-center justify-between">
                <span className="cat-badge flex h-9 w-9 items-center justify-center rounded-[8px]">
                  <CategoryIcon categoryId={cat.id} className="h-4 w-4" />
                </span>
                <span className="text-[13px] font-extrabold tabular-nums text-[var(--ink-2)]">
                  {cat.count}
                </span>
              </div>
              <div>
                <div className="text-[14px] font-extrabold text-[var(--ink)] group-hover:underline">
                  {tCat(cat.id, cat.shortName)}
                </div>
                <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-[var(--ink-3)]">
                  {cat.description}
                </p>
              </div>
            </RouteLink>
          ))}
        </div>
      </section>

      {/* NUMBERED CATEGORY SHOWCASES 01-11 */}
      <section className="space-y-12">
        {(showAllShowcases ? SHOWCASE_ORDER : SHOWCASE_ORDER.slice(0, 2)).map(({ num, id }) => {
          const cat = getCategoryMeta(id);
          const catTools = TOOLS.filter((t) => t.category === id);
          if (catTools.length === 0) return null;
          const leadTool = catTools[0];
          const restTools = catTools.slice(1, 5);

          return (
            <div key={id} data-cat={id} className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[var(--line-soft)] pb-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span className="cat-badge rounded-[6px] px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums">
                      {num}
                    </span>
                    <span className="text-[12px] font-bold uppercase tracking-wider text-[var(--ink-3)]">
                      {tCat(cat.id, cat.shortName)}
                    </span>
                  </div>
                  <h2 className="text-[32px] sm:text-[42px] font-extrabold leading-[0.95] tracking-[-0.04em] text-[var(--ink)]">
                    {cat.name}
                  </h2>
                </div>

                <RouteLink
                  to={{ view: 'category', categoryId: id }}
                  onNavigate={() => onNavigate({ view: 'category', categoryId: id })}
                  className="glass-pill inline-flex items-center gap-1.5 rounded-[10px] px-3.5 py-2 text-[13px] font-bold text-[var(--ink)] shrink-0 self-start sm:self-auto"
                >
                  <span>{t('dash.toolsCountLabel', { count: cat.count })}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </RouteLink>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
                {/* Featured Lead Bento Card */}
                <RouteLink
                  to={{ view: 'tool', toolId: leadTool.id }}
                  onNavigate={() => onOpenTool(leadTool.id)}
                  className="lg:col-span-5 glass-panel glass-interactive overflow-hidden text-left flex flex-col justify-between group"
                >
                  <div className="cat-featured-strip px-4 pt-3 pb-4 border-b border-[var(--edge)] flex items-center justify-between">
                    <span className="text-[11px] font-bold text-[var(--ink-2)]">
                      {tCat(cat.id, cat.shortName)}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--ink-2)]">
                      {t('dash.featured')}
                    </span>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <span className="cat-badge inline-flex h-10 w-10 items-center justify-center rounded-[10px]">
                        <ToolIcon toolId={leadTool.id} category={leadTool.category} className="h-5 w-5" />
                      </span>
                      <h3 className="text-[20px] font-extrabold leading-tight tracking-[-0.025em] text-[var(--ink)] group-hover:underline">
                        {leadTool.name}
                      </h3>
                      <p className="text-[13px] leading-relaxed text-[var(--ink-2)]">
                        {leadTool.description}
                      </p>
                    </div>
                    <div className="flex items-center justify-end text-[13px] font-bold text-[var(--ink)]">
                      <span className="inline-flex items-center gap-1 group-hover:underline">
                        <span>{t('dash.open')}</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </div>
                </RouteLink>

                {/* 4 Companion Tool Cards */}
                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {restTools.map((tool) => {
                    const isFav = favorites.includes(tool.id);
                    return (
                      <div
                        key={tool.id}
                        className="relative glass-panel glass-interactive min-h-[126px]"
                      >
                        <RouteLink
                          to={{ view: 'tool', toolId: tool.id }}
                          onNavigate={() => onOpenTool(tool.id)}
                          className="p-4 flex flex-col justify-between gap-3 group h-full"
                        >
                          <div className="flex items-start justify-between gap-2 pr-6">
                            <span className="cat-badge flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]">
                              <ToolIcon toolId={tool.id} category={tool.category} className="h-4 w-4" />
                            </span>
                            {tool.inputTag && (
                              <span className="rounded-full bg-[var(--surface-2)] border border-[var(--edge)] px-2 py-0.5 text-[10.5px] font-semibold text-[var(--ink-3)]">
                                {tool.inputTag}
                              </span>
                            )}
                          </div>
                          <div>
                            <h3 className="text-[15px] font-extrabold text-[var(--ink)] group-hover:underline">
                              {tool.name}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-[12px] leading-snug text-[var(--ink-3)]">
                              {tool.description}
                            </p>
                          </div>
                        </RouteLink>
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(tool.id)}
                          aria-label={`Favorite ${tool.name}`}
                          className="absolute top-3.5 right-3.5 z-10 p-1 text-[var(--ink-3)] hover:text-[var(--ink)] transition"
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${isFav ? 'fill-[var(--yellow)] text-[var(--ink)]' : ''}`}
                          />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
        })}
        {SHOWCASE_ORDER.length > 2 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllShowcases((v) => !v)}
              className="glass-pill inline-flex items-center gap-2 rounded-[10px] px-4 py-2.5 text-[13px] font-bold text-[var(--ink)] hover:border-[var(--ink-2)]"
            >
              <span>
                {showAllShowcases
                  ? 'Show fewer category showcases'
                  : `Explore ${SHOWCASE_ORDER.length - 2} more category showcases`}
              </span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* SECTION 12: PRIVACY SPLIT CARD */}
      <section className="glass-panel overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-7 bg-[var(--ink)] text-[var(--paper)] p-6 sm:p-9 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="rounded-[6px] bg-[var(--cyan)] px-2 py-0.5 font-mono text-[11px] font-bold text-[#111110]">
                12
              </span>
              <span className="text-[12px] font-bold uppercase tracking-wider opacity-80">
                {t('dash.privacySection')}
              </span>
            </div>

            <h2 className="text-[36px] sm:text-[50px] font-extrabold leading-[0.94] tracking-[-0.04em]">
              {t('dash.privacyHeadlinePrefix')}{' '}
              <span className="inline-block -rotate-1 rounded-[10px] bg-[var(--cyan)] px-3 py-0.5 text-[#111110]">
                {t('dash.privacyHeadlineHighlight')}
              </span>
            </h2>

            <p className="max-w-lg text-[14px] opacity-80 leading-relaxed">
              {t('dash.privacyLead')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              {
                icon: ShieldCheck,
                title: t('dash.noUploads'),
                desc: t('dash.noUploadsDesc'),
              },
              {
                icon: Lock,
                title: t('dash.noAccount'),
                desc: t('dash.noAccountDesc'),
              },
              {
                icon: Cpu,
                title: t('dash.noCloudAi'),
                desc: t('dash.noCloudAiDesc'),
              },
              {
                icon: WifiOff,
                title: t('dash.worksOffline'),
                desc: t('dash.worksOfflineDesc'),
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[var(--cyan)] text-[#111110]">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <div className="text-[13px] font-bold">{item.title}</div>
                  <div className="text-[12px] opacity-75 leading-snug">{item.desc}</div>
                </div>
              </div>
            ))}
          </div>

          <div>
            <RouteLink
              to={{ view: 'privacy' }}
              onNavigate={() => onNavigate({ view: 'privacy' })}
              className="inline-flex items-center gap-1.5 rounded-[10px] bg-[var(--cyan)] px-4 py-2.5 text-[13px] font-extrabold text-[#111110] hover:brightness-95 transition"
            >
              <span>{t('dash.howItWorks')}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </RouteLink>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[var(--surface)] p-5 sm:p-6 flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-[var(--edge)]">
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-extrabold text-[var(--ink)]">
              {t('dash.privacyTools')} · {getCategoryMeta('security').count}
            </span>
            <RouteLink
              to={{ view: 'category', categoryId: 'security' }}
              onNavigate={() => onNavigate({ view: 'category', categoryId: 'security' })}
              className="text-xs font-bold text-[var(--accent)] hover:underline"
            >
              {t('dash.all')} →
            </RouteLink>
          </div>
          <div className="divide-y divide-[var(--line-soft)]">
            {securityTools.slice(0, 7).map((tool) => (
              <RouteLink
                key={tool.id}
                data-cat="security"
                to={{ view: 'tool', toolId: tool.id }}
                onNavigate={() => onOpenTool(tool.id)}
                className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-[var(--hover)] px-2 -mx-2 rounded-[8px] transition group"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="cat-badge flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px]">
                    <ToolIcon toolId={tool.id} category={tool.category} className="h-3.5 w-3.5" />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-bold text-[var(--ink)] group-hover:underline">
                      {tool.name}
                    </div>
                    <div className="truncate text-[11.5px] text-[var(--ink-3)]">
                      {tool.description}
                    </div>
                  </div>
                </div>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-3)]" />
              </RouteLink>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="glass-panel p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="text-[15px] font-extrabold text-[var(--ink)]">
              {t('dash.footerTitle')}
            </div>
            <div className="mt-0.5 text-[12px] text-[var(--ink-3)]">
              {t('dash.footerSub', { count: TOOLS.length })}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={BUY_ME_A_COFFEE_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--yellow)] border border-[var(--edge)] shadow-[var(--sh-sm)] px-3.5 py-2 text-xs font-bold text-[#111110] hover:brightness-95 transition"
            >
              <Coffee className="h-3.5 w-3.5" />
              <span>{t('dash.buyCoffee')}</span>
            </a>
            <RouteLink
              to={{ view: 'blog' }}
              onNavigate={() => onNavigate({ view: 'blog' })}
              className="glass-pill rounded-[8px] px-3 py-2 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {t('nav.blog')}
            </RouteLink>
            <RouteLink
              to={{ view: 'privacy' }}
              onNavigate={() => onNavigate({ view: 'privacy' })}
              className="glass-pill rounded-[8px] px-3 py-2 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {t('nav.privacy')}
            </RouteLink>
            <RouteLink
              to={{ view: 'contact' }}
              onNavigate={() => onNavigate({ view: 'contact' })}
              className="glass-pill rounded-[8px] px-3 py-2 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {t('nav.contact')}
            </RouteLink>
            <RouteLink
              to={{ view: 'settings' }}
              onNavigate={() => onNavigate({ view: 'settings' })}
              className="glass-pill rounded-[8px] px-3 py-2 text-xs font-semibold text-[var(--ink-2)] hover:text-[var(--ink)]"
            >
              {t('nav.settings')}
            </RouteLink>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[var(--line-soft)]">
          {CATEGORIES.map((cat) => (
            <RouteLink
              key={cat.id}
              to={{ view: 'category', categoryId: cat.id }}
              onNavigate={() => onNavigate({ view: 'category', categoryId: cat.id })}
              className="rounded-[6px] px-2.5 py-1 text-[12px] font-semibold text-[var(--ink-3)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)] transition"
            >
              {tCat(cat.id, cat.shortName)}
            </RouteLink>
          ))}
        </div>
      </footer>
    </div>
  );
};

function getBrandInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

const SponsorBadge: React.FC<{
  name: string;
  logoUrl?: string;
  accent: SponsorAccent;
  sizeClass: string;
}> = ({ name, logoUrl, accent, sizeClass }) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const showImage = Boolean(logoUrl) && failedUrl !== logoUrl;

  return (
    <div
      className={`flex shrink-0 items-center justify-center overflow-hidden border border-[var(--edge)] shadow-[var(--sh-sm)] ${sizeClass} ${
        showImage ? 'bg-[var(--surface)]' : getSponsorAccentClass(accent)
      }`}
    >
      {showImage ? (
        <img
          src={logoUrl}
          alt={`${name} logo`}
          className="h-full w-full object-contain p-0.5"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailedUrl(logoUrl ?? null)}
        />
      ) : (
        <span className="text-[11px] font-black tracking-tight select-none">
          {getBrandInitials(name)}
        </span>
      )}
    </div>
  );
};
