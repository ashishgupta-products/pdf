export type SponsorSlotId = 'powered-by' | 'sponsor' | `slot-${number}`;

export type SponsorAccent =
  | 'yellow'
  | 'blue'
  | 'coral'
  | 'acid'
  | 'mint'
  | 'lavender'
  | 'surface';

export interface SponsorEntry {
  /** Unique identifier for this campaign (auto-generated if omitted in Google Sheet). */
  id: string;
  /** Placement slot on the dashboard hero card. */
  slot: SponsorSlotId;
  /** Display brand or product name. */
  name: string;
  /** Short one-line description shown under the brand name. */
  tagline: string;
  /** Destination URL (must be http:// or https://). */
  url: string;
  /** Optional button label for the "powered-by" slot (defaults to "Visit"). */
  ctaLabel?: string;
  /** Optional badge override (defaults to localized "Partner" or "Sponsor slot 01/02"). */
  badge?: string;
  /** Optional square logo URL or data URI. Falls back to brand initials if omitted or broken. */
  logoUrl?: string;
  /** Background accent token for the logo badge. */
  accent?: SponsorAccent;
  /** Set to false (or uncheck in Google Sheets) to pause without deleting. */
  active: boolean;
  /** Optional inclusive start date in YYYY-MM-DD (local date). */
  startsAt?: string;
  /** Optional inclusive end date in YYYY-MM-DD (local date). */
  endsAt?: string;
  /** Optional utm_campaign override (defaults to the slot id). */
  utmCampaign?: string;
}

/**
 * Paste your published Google Sheet CSV URL here (or set VITE_SPONSORS_URL in .env / hosting env).
 *
 * In Google Sheets:
 * File -> Share -> Publish to web -> Select your sheet -> "Comma-separated values (.csv)" -> Publish.
 * Example:
 * https://docs.google.com/spreadsheets/d/e/2PACX-.../pub?gid=0&single=true&output=csv
 */
export const SPONSORS_SHEET_URL =
  'https://docs.google.com/spreadsheets/d/1ccDE0GQIMSJA-SvKgo53X4cZyKg0Akm0DmXY7FolRSE/gviz/tq?tqx=out:csv&gid=0';

export function getSponsorsFeedUrl(): string {
  const fromEnv =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_SPONSORS_URL
      ? import.meta.env.VITE_SPONSORS_URL.trim()
      : '';
  return fromEnv || SPONSORS_SHEET_URL.trim();
}

/**
 * Static fallback sponsors used when no remote Google Sheet URL is configured
 * or when the user is offline.
 */
export const SPONSORS: SponsorEntry[] = [];

const ACCENT_CLASSES: Record<SponsorAccent, string> = {
  yellow: 'bg-[var(--yellow)] text-[#111110]',
  blue: 'bg-[var(--blue)] text-[#111110]',
  coral: 'bg-[var(--coral)] text-[#111110]',
  acid: 'bg-[var(--acid)] text-[#111110]',
  mint: 'bg-[var(--mint)] text-[#111110]',
  lavender: 'bg-[var(--lavender)] text-[#111110]',
  surface: 'bg-[var(--surface)] text-[var(--ink)]',
};

const VALID_ACCENTS = new Set<SponsorAccent>([
  'yellow',
  'blue',
  'coral',
  'acid',
  'mint',
  'lavender',
  'surface',
]);

/**
 * Returns local calendar date formatted as YYYY-MM-DD so start/end dates
 * behave consistently with calendar dates without UTC off-by-one shifts.
 */
export function toLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Returns true if the sponsor entry is active on the given YYYY-MM-DD date.
 */
export function isSponsorActiveOnDate(entry: SponsorEntry, dateStr: string): boolean {
  if (!entry.active) return false;
  if (entry.startsAt && dateStr < entry.startsAt) return false;
  if (entry.endsAt && dateStr > entry.endsAt) return false;
  return true;
}

/**
 * Returns the first currently active sponsor configured for a given slot, or null.
 */
export function getActiveSponsorForSlot(
  slot: SponsorSlotId,
  sponsors: SponsorEntry[] = SPONSORS,
  now: Date = new Date()
): SponsorEntry | null {
  const today = toLocalDateString(now);
  return sponsors.find((entry) => entry.slot === slot && isSponsorActiveOnDate(entry, today)) ?? null;
}

/**
 * Returns all currently active sponsors for the "Sponsored by" section
 * (every active entry whose slot is not "powered-by"), preserving sheet order.
 */
export function getActiveSponsors(
  sponsors: SponsorEntry[] = SPONSORS,
  now: Date = new Date()
): SponsorEntry[] {
  const today = toLocalDateString(now);
  return sponsors.filter(
    (entry) => entry.slot !== 'powered-by' && isSponsorActiveOnDate(entry, today)
  );
}

/**
 * Builds a safe outbound sponsor URL with UTM attribution parameters
 * (preserving any UTM params already supplied on the URL).
 */
export function buildSponsorHref(entry: SponsorEntry): string {
  try {
    const parsed = new URL(entry.url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return '#';
    }
    if (!parsed.searchParams.has('utm_source')) {
      parsed.searchParams.set('utm_source', 'jellykit');
    }
    if (!parsed.searchParams.has('utm_medium')) {
      parsed.searchParams.set('utm_medium', 'sponsor');
    }
    if (!parsed.searchParams.has('utm_campaign')) {
      parsed.searchParams.set('utm_campaign', entry.utmCampaign ?? entry.slot);
    }
    return parsed.toString();
  } catch {
    return '#';
  }
}

export function getSponsorAccentClass(accent: SponsorAccent = 'surface'): string {
  return ACCENT_CLASSES[accent] ?? ACCENT_CLASSES.surface;
}

function normalizeKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
}

function normalizeSlot(raw: string | undefined): SponsorSlotId | null {
  const val = normalizeKey(raw ?? '');
  if (val === 'poweredby') return 'powered-by';
  if (val === 'sponsor' || val === 'sponsored') return 'sponsor';
  const slotMatch = /^slot(\d+)$/.exec(val);
  if (slotMatch) return `slot-${Number(slotMatch[1])}`;
  return null;
}

function parseBooleanFlag(raw: unknown): boolean {
  if (typeof raw === 'boolean') return raw;
  const val = String(raw ?? '')
    .trim()
    .toLowerCase();
  return val === 'true' || val === '1' || val === 'yes' || val === 'active';
}

function normalizeAccent(raw: unknown): SponsorAccent | undefined {
  const val = String(raw ?? '')
    .trim()
    .toLowerCase() as SponsorAccent;
  return VALID_ACCENTS.has(val) ? val : undefined;
}

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Normalizes date strings from Google Sheets (e.g. YYYY-MM-DD, YYYY/MM/DD,
 * or date-picker exports like MM/DD/YYYY or "Dec 17, 2026") to YYYY-MM-DD.
 */
export function normalizeDateInput(raw: string | undefined): string | undefined {
  const val = (raw ?? '').trim();
  if (!val) return undefined;

  const isoMatch = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:T.*)?$/.exec(val);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
  }

  const slashMatch = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(val);
  if (slashMatch) {
    const first = Number(slashMatch[1]);
    const second = Number(slashMatch[2]);
    const year = slashMatch[3];
    const [month, day] = first > 12 ? [second, first] : [first, second];
    return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  }

  const parsed = new Date(val);
  if (!Number.isNaN(parsed.getTime())) {
    return toLocalDateString(parsed);
  }

  return undefined;
}

/**
 * Extracts a clean hostname (without leading "www.") for display on sponsor cards.
 */
export function getSponsorHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, '');
  } catch {
    return '';
  }
}

function normalizeSponsorRecord(
  record: Record<string, unknown>,
  rowIndex: number
): SponsorEntry | null {
  const normalized: Record<string, string> = {};
  for (const [k, v] of Object.entries(record)) {
    if (v !== undefined && v !== null) {
      normalized[normalizeKey(k)] = String(v).trim();
    }
  }

  const slot = normalizeSlot(normalized.slot);
  const name = normalized.name ?? '';
  const tagline = normalized.tagline ?? '';
  const url = normalized.url ?? '';

  if (!slot || !name || !tagline || !isValidHttpUrl(url)) {
    return null;
  }

  const id = normalized.id || `${slot}-${rowIndex}`;
  const logoUrl =
    normalized.logourl && isValidHttpUrl(normalized.logourl) ? normalized.logourl : undefined;

  return {
    id,
    slot,
    name,
    tagline,
    url,
    ctaLabel: normalized.ctalabel || undefined,
    badge: normalized.badge || undefined,
    logoUrl,
    accent: normalizeAccent(normalized.accent),
    active: parseBooleanFlag(normalized.active),
    startsAt: normalizeDateInput(normalized.startsat),
    endsAt: normalizeDateInput(normalized.endsat),
    utmCampaign: normalized.utmcampaign || undefined,
  };
}

/**
 * RFC-4180 CSV parser (handles quoted commas, escaped quotes, and CRLF/LF).
 */
export function parseCsvRows(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && text[i + 1] === '\n') {
        i++;
      }
      row.push(cell);
      if (row.some((c) => c.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  row.push(cell);
  if (row.some((c) => c.trim() !== '')) {
    rows.push(row);
  }

  return rows;
}

/**
 * Parses a published Google Sheet CSV export into validated SponsorEntry items.
 */
export function parseSponsorsCsv(csvText: string): SponsorEntry[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0];
  const entries: SponsorEntry[] = [];

  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = values[idx] ?? '';
    });
    const entry = normalizeSponsorRecord(record, i);
    if (entry) entries.push(entry);
  }

  return entries;
}

/**
 * Parses a JSON array (or `{ sponsors: [...] }`) into validated SponsorEntry items.
 */
export function parseSponsorsJson(jsonText: string): SponsorEntry[] {
  const parsed: unknown = JSON.parse(jsonText);
  const rawList = Array.isArray(parsed)
    ? parsed
    : parsed && typeof parsed === 'object' && Array.isArray((parsed as { sponsors?: unknown }).sponsors)
      ? (parsed as { sponsors: unknown[] }).sponsors
      : [];

  const entries: SponsorEntry[] = [];
  rawList.forEach((item, idx) => {
    if (item && typeof item === 'object' && !Array.isArray(item)) {
      const entry = normalizeSponsorRecord(item as Record<string, unknown>, idx + 1);
      if (entry) entries.push(entry);
    }
  });
  return entries;
}

/**
 * Fetches sponsors from a remote CSV (Google Sheets) or JSON endpoint without sending cookies.
 */
export async function fetchSponsorsFromUrl(
  url: string,
  signal?: AbortSignal
): Promise<SponsorEntry[]> {
  if (!isValidHttpUrl(url)) {
    throw new Error('Invalid sponsors feed URL');
  }

  const response = await fetch(url, {
    method: 'GET',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-cache',
    signal,
  });

  if (!response.ok) {
    throw new Error(`Sponsors feed returned HTTP ${response.status}`);
  }

  const body = await response.text();
  const contentType = response.headers.get('content-type') ?? '';
  const trimmed = body.trimStart();

  if (contentType.includes('application/json') || trimmed.startsWith('[') || trimmed.startsWith('{')) {
    return parseSponsorsJson(body);
  }

  return parseSponsorsCsv(body);
}
