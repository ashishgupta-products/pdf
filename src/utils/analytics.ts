import type { SponsorEntry } from '../config/sponsors';

/**
 * Optional tracking endpoint (e.g. a Cloudflare Worker or custom endpoint).
 * Set VITE_TRACKING_URL in .env / hosting environment variables, or paste here once deployed.
 * When empty, zero extra network requests are made (still forwards to Umami/Plausible if loaded).
 */
export const TRACKING_ENDPOINT_URL = '';

const SESSION_VIEWS_KEY = 'jellykit-tracked-views-v1';
const MAX_SESSION_PATHS = 60;

declare global {
  interface Window {
    umami?: { track: (eventName: string, data?: Record<string, string>) => void };
    plausible?: (eventName: string, options?: { props?: Record<string, string> }) => void;
  }
}

export function getTrackingEndpointUrl(): string {
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_TRACKING_URL
      ? import.meta.env.VITE_TRACKING_URL.trim()
      : '';
  return fromEnv || TRACKING_ENDPOINT_URL.trim();
}

function isValidEndpoint(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Fires a lightweight, non-blocking, cookie-free beacon without CORS preflight.
 */
function sendLightweightBeacon(payload: Record<string, string>): void {
  const endpoint = getTrackingEndpointUrl();
  if (!endpoint || !isValidEndpoint(endpoint)) return;

  const body = JSON.stringify(payload);
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'text/plain;charset=UTF-8' });
      if (navigator.sendBeacon(endpoint, blob)) return;
    }
    void fetch(endpoint, {
      method: 'POST',
      mode: 'no-cors',
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
      body,
    }).catch(() => {});
  } catch {
    // Never impact user experience if tracking is blocked or offline
  }
}

function hasTrackedPathInSession(path: string): boolean {
  try {
    const raw = window.sessionStorage.getItem(SESSION_VIEWS_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as string[];
    return Array.isArray(list) && list.includes(path);
  } catch {
    return false;
  }
}

function markPathTrackedInSession(path: string): void {
  try {
    const raw = window.sessionStorage.getItem(SESSION_VIEWS_KEY);
    const list = raw ? (JSON.parse(raw) as string[]) : [];
    const next = Array.isArray(list) ? list.filter((p) => p !== path) : [];
    next.push(path);
    window.sessionStorage.setItem(
      SESSION_VIEWS_KEY,
      JSON.stringify(next.slice(-MAX_SESSION_PATHS))
    );
  } catch {
    // Ignore storage unavailability
  }
}

function scheduleOnIdle(fn: () => void): void {
  if (typeof window === 'undefined') return;
  const ric = (window as unknown as { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;
  if (typeof ric === 'function') {
    ric(fn, { timeout: 2000 });
  } else {
    window.setTimeout(fn, 800);
  }
}

/**
 * Records a page/tool view at most once per unique path per browser session
 * and defers network dispatch until the browser is idle so site speed stays unaffected.
 */
export function trackPageView(path: string): void {
  if (typeof window === 'undefined') return;
  const cleanPath = path || '/';
  if (hasTrackedPathInSession(cleanPath)) return;
  markPathTrackedInSession(cleanPath);

  scheduleOnIdle(() => {
    sendLightweightBeacon({
      event: 'page_view',
      target: cleanPath,
      slot: '',
    });
  });
}

/**
 * Records an outbound click on a Powered-by or Sponsored-by card.
 * Uses sendBeacon so navigation in a new tab is never delayed.
 */
export function trackSponsorClick(entry: SponsorEntry): void {
  if (typeof window === 'undefined') return;

  try {
    window.umami?.track('sponsor_click', {
      id: entry.id,
      name: entry.name,
      slot: entry.slot,
    });
    window.plausible?.('sponsor_click', {
      props: { id: entry.id, name: entry.name, slot: entry.slot },
    });
  } catch {
    // Ignore third-party script errors
  }

  sendLightweightBeacon({
    event: 'sponsor_click',
    target: entry.id,
    slot: entry.slot,
    name: entry.name,
  });
}
