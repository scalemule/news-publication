/**
 * What one paper remembers about reader alerts, in this browser only. The
 * alerts themselves live on the network's own site: papers never ask the
 * browser for notification permission.
 */
export const ALERTS_HUB = "https://bayareanewsnetwork.com";
export const ALERTS_STORAGE_KEY = "sm_reader_alerts_v1";
export const ALERTS_ON_HASH = "#alerts=on";
/** Stories of one section, within 30 days, before the invitation shows. */
export const STORIES_BEFORE_INVITING = 3;
const DAY = 24 * 60 * 60 * 1000;
const READING_WINDOW = 30 * DAY;
const PAUSE_AFTER_NO = 60 * DAY;

export interface ReaderAlertsState {
  /** Alerts are on: the hub said so, or a sister paper passed it along. */
  on?: boolean;
  /** "Not now" answers, and when the latest was given. */
  no?: number;
  noAt?: number;
  /** Section -> story path -> when it was opened. */
  read?: Record<string, Record<string, number>>;
}

export function parseReaderAlertsState(raw: string | null): ReaderAlertsState {
  if (!raw) return {};
  try {
    const value = JSON.parse(raw) as ReaderAlertsState;
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

/** Count a story once. Old stories drop out; only the newest few are kept. */
export function rememberStory(state: ReaderAlertsState, section: string, story: string, now: number): ReaderAlertsState {
  const read: Record<string, Record<string, number>> = {};
  for (const [name, stories] of Object.entries(state.read ?? {})) {
    const fresh = Object.entries(stories).filter(([, at]) => now - at < READING_WINDOW);
    if (fresh.length) read[name] = Object.fromEntries(fresh);
  }
  const newest = Object.entries({ ...read[section], [story]: now }).sort((a, b) => b[1] - a[1]).slice(0, STORIES_BEFORE_INVITING);
  read[section] = Object.fromEntries(newest);
  return { ...state, read };
}

/** Never again after two "Not now", and not for 60 days after the first. */
export function mayInvite(state: ReaderAlertsState, now: number): boolean {
  if (state.on || (state.no ?? 0) >= 2) return false;
  return state.noAt === undefined || now - state.noAt >= PAUSE_AFTER_NO;
}

export function readEnough(state: ReaderAlertsState, section: string): boolean {
  return Object.keys(state.read?.[section] ?? {}).length >= STORIES_BEFORE_INVITING;
}

export function declined(state: ReaderAlertsState, now: number): ReaderAlertsState {
  return { ...state, no: (state.no ?? 0) + 1, noAt: now };
}

/** The hub's page for this paper; the reader comes back to `path` afterwards. */
export function alertsUrl(slug: string, path?: string): string {
  const url = new URL("/alerts", ALERTS_HUB);
  url.searchParams.set("paper", slug);
  if (path && path.length <= 500 && /^\/(?![/\\])/.test(path)) url.searchParams.set("return", path);
  return url.href;
}

/**
 * The same page for a signed-in reader. A deliberate click: the hub asks
 * Ledvery once whether it already knows the reader, and shows the page either way.
 */
export function alertsAccountUrl(slug: string): string {
  const url = new URL("/api/paw-auth/resume", ALERTS_HUB);
  url.searchParams.set("next", `/alerts?paper=${encodeURIComponent(slug)}`);
  return url.href;
}
