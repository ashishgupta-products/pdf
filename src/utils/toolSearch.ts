import { CATEGORIES, TOOLS, getCategoryMeta } from '../data/catalog';
import { getCanonicalToolSlug } from './router';
import type { CategoryId, ToolItem } from '../types/jellykit';

export interface ToolSearchOptions {
  query: string;
  onlyLive?: boolean;
  category?: CategoryId | 'all';
  recentToolIds?: string[];
  favorites?: string[];
}

export function matchesToolTokens(tool: ToolItem, tokens: string[]): boolean {
  if (tokens.length === 0) return true;
  const cat = getCategoryMeta(tool.category);
  const canonicalSlug = getCanonicalToolSlug(tool.id);
  const haystack = [
    tool.name,
    tool.id,
    canonicalSlug,
    tool.description,
    tool.category,
    cat.name,
    cat.shortName,
    tool.inputTag ?? '',
    ...tool.keywords,
  ]
    .join(' ')
    .toLowerCase();

  return tokens.every((tok) => haystack.includes(tok));
}

export function scoreToolMatch(
  tool: ToolItem,
  q: string,
  tokens: string[],
  recentIndexMap: Map<string, number>,
  favoriteSet: Set<string>
): number {
  let score = 0;
  const name = tool.name.toLowerCase();
  const id = tool.id.toLowerCase();
  const slug = getCanonicalToolSlug(tool.id).toLowerCase();
  const desc = tool.description.toLowerCase();
  const cat = getCategoryMeta(tool.category);
  const catText = `${cat.name} ${cat.shortName}`.toLowerCase();
  const tag = (tool.inputTag ?? '').toLowerCase();

  if (q) {
    if (name === q || id === q || slug === q) score += 1000;
    else if (name.startsWith(q)) score += 420;
    else if (name.includes(q)) score += 240;
    else if (id.includes(q) || slug.includes(q)) score += 180;

    for (const tok of tokens) {
      if (name.split(/[\s/\-–—]+/).some((w) => w.startsWith(tok))) score += 85;
      else if (name.includes(tok)) score += 45;

      if (id.includes(tok) || slug.includes(tok)) score += 35;
      if (tool.keywords.some((k) => k.toLowerCase() === tok)) score += 65;
      else if (tool.keywords.some((k) => k.toLowerCase().includes(tok))) score += 28;

      if (tag === tok || (tag && tag.includes(tok))) score += 22;
      if (catText.includes(tok)) score += 16;
      if (desc.includes(tok)) score += 12;
    }
  } else {
    if (tool.quickAction) score += 40;
    if (tool.mostUsedRank !== undefined) score += Math.max(0, 30 - tool.mostUsedRank);
    if (tool.featured) score += 20;
    if (tool.popular) score += 15;
  }

  const recentIdx = recentIndexMap.get(tool.id);
  if (recentIdx !== undefined) {
    score += Math.max(10, 60 - recentIdx * 2);
  }
  if (favoriteSet.has(tool.id)) score += 18;
  if (tool.implemented) score += 25;

  return score;
}

export function searchTools({
  query,
  onlyLive = false,
  category = 'all',
  recentToolIds = [],
  favorites = [],
}: ToolSearchOptions): ToolItem[] {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const recentIndexMap = new Map<string, number>();
  recentToolIds.forEach((id, idx) => recentIndexMap.set(id, idx));
  const favoriteSet = new Set(favorites);

  const matched = TOOLS.filter((tool) => {
    if (onlyLive && !tool.implemented) return false;
    if (category !== 'all' && tool.category !== category) return false;
    return matchesToolTokens(tool, tokens);
  });

  return matched.sort((a, b) => {
    const diff =
      scoreToolMatch(b, q, tokens, recentIndexMap, favoriteSet) -
      scoreToolMatch(a, q, tokens, recentIndexMap, favoriteSet);
    if (diff !== 0) return diff;
    return a.name.localeCompare(b.name);
  });
}

export function searchCategories(query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const tokens = q.split(/\s+/).filter(Boolean);
  return CATEGORIES.filter((cat) => {
    if (!cat.showInDirectory) return false;
    const text = `${cat.name} ${cat.shortName} ${cat.description} ${cat.id}`.toLowerCase();
    return tokens.every((tok) => text.includes(tok));
  }).slice(0, 4);
}
