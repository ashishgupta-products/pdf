import { useEffect, useState } from 'react';
import {
  SPONSORS,
  fetchSponsorsFromUrl,
  getSponsorsFeedUrl,
  type SponsorEntry,
} from '../config/sponsors';

const CACHE_KEY = 'jellykit-sponsors-cache-v1';
const CACHE_TTL_MS = 2 * 60 * 1000;

interface CachedSponsorsPayload {
  url: string;
  fetchedAt: number;
  entries: SponsorEntry[];
}

function readCachedSponsors(feedUrl: string): SponsorEntry[] | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedSponsorsPayload;
    if (
      parsed.url === feedUrl &&
      Array.isArray(parsed.entries) &&
      Date.now() - parsed.fetchedAt < CACHE_TTL_MS
    ) {
      return parsed.entries;
    }
  } catch {
    // Ignore storage unavailability or corrupted cache
  }
  return null;
}

function writeCachedSponsors(feedUrl: string, entries: SponsorEntry[]): void {
  try {
    const payload: CachedSponsorsPayload = {
      url: feedUrl,
      fetchedAt: Date.now(),
      entries,
    };
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota errors
  }
}

/**
 * Loads sponsors from the configured Google Sheet CSV (or JSON) feed using
 * stale-while-revalidate: renders cached entries immediately if available,
 * while always fetching fresh sheet data on mount.
 */
export function useSponsors(): SponsorEntry[] {
  const feedUrl = getSponsorsFeedUrl();
  const [sponsors, setSponsors] = useState<SponsorEntry[]>(() => {
    if (!feedUrl || typeof window === 'undefined') return SPONSORS;
    return readCachedSponsors(feedUrl) ?? SPONSORS;
  });

  useEffect(() => {
    if (!feedUrl) return;

    const controller = new AbortController();
    fetchSponsorsFromUrl(feedUrl, controller.signal)
      .then((entries) => {
        writeCachedSponsors(feedUrl, entries);
        setSponsors(entries);
      })
      .catch(() => {
        // Keep cached/static fallback silently if offline, blocked, or sheet unavailable
      });

    return () => controller.abort();
  }, [feedUrl]);

  return sponsors;
}
