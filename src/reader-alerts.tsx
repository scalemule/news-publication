"use client";
/**
 * Reader alerts on a paper: a quiet bell, an invitation after a few stories,
 * and a mark that stops repeat invitations. Nothing here opens a browser
 * permission box; that happens on the network's alerts page, after the reader
 * presses "Turn on" there.
 *
 * Styles: import `@scalemule/news-publication/reader-alerts.css`.
 */
import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { isCategoryAllowed } from "@scalemule/compliance";
import { isNetworkHostname } from "./network";
import {
  ALERTS_ON_HASH, ALERTS_STORAGE_KEY, alertsAccountUrl, alertsUrl, declined, mayInvite, parseReaderAlertsState, readEnough, rememberStory,
  type ReaderAlertsState,
} from "./reader-alerts-state";

export { alertsAccountUrl, alertsUrl } from "./reader-alerts-state";
export type ReaderAlertsEvent = { name: "invited" | "opened" | "declined"; placement: ReaderAlertsPlacement };
export type ReaderAlertsPlacement = "story" | "newsletter" | "account";

const CHANGED = "sm:reader-alerts";
function load(): ReaderAlertsState {
  try { return parseReaderAlertsState(window.localStorage.getItem(ALERTS_STORAGE_KEY)); } catch { return {}; }
}
function save(state: ReaderAlertsState): void {
  try { window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(state)); } catch { /* storage blocked: nothing is remembered */ }
  window.dispatchEvent(new Event(CHANGED));
}
function subscribe(onChange: () => void): () => void {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}
const isOn = () => Boolean(load().on);

/**
 * Put once in the layout; draws nothing. Takes `#alerts=on` off the address a
 * reader returns with, remembers it, and passes it along on links to sister
 * papers (as a fragment: it never reaches a server or splits a page cache).
 */
export function ReaderAlertsMark(): null {
  useEffect(() => {
    if (window.location.hash === ALERTS_ON_HASH) {
      save({ ...load(), on: true });
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
    }
    const pass = (event: MouseEvent) => {
      const anchor = (event.target as Element | null)?.closest?.("a");
      if (!anchor?.href || anchor.hash || !load().on) return;
      try {
        const url = new URL(anchor.href);
        if (url.protocol !== "https:" || url.hostname === window.location.hostname || !isNetworkHostname(url.hostname)) return;
        anchor.hash = ALERTS_ON_HASH;
      } catch { /* not an address */ }
    };
    document.addEventListener("click", pass, { capture: true });
    return () => document.removeEventListener("click", pass, { capture: true });
  }, []);
  return null;
}

function Bell() {
  return <svg className="sm-reader-alerts__bell" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
    <path d="M6 10a6 6 0 1 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7Zm4 10a2 2 0 0 0 4 0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export interface ReaderAlertsProps {
  /** The paper's slug and name, as in the network directory. */
  slug: string;
  name: string;
  placement: ReaderAlertsPlacement;
  /** `story`: the section this story belongs to; the invitation waits for three of them. */
  section?: { id: string; name: string } | null;
  onEvent?: (event: ReaderAlertsEvent) => void;
}

/** The bell. In a story it becomes an invitation after three stories of one section. */
export function ReaderAlerts({ slug, name, placement, section, onEvent }: ReaderAlertsProps) {
  const titleId = useId();
  const on = useSyncExternalStore(subscribe, isOn, () => false);
  const [invite, setInvite] = useState(false);
  const [path, setPath] = useState<string | undefined>(undefined);
  const sectionId = section?.id;

  useEffect(() => {
    const here = window.location.pathname;
    // After hydration, so a cached page is the same for every reader.
    queueMicrotask(() => {
      setPath(here);
      if (placement === "account") return;
      let state = load();
      if (placement === "story") {
        if (!sectionId) return;
        if (isCategoryAllowed("functional")) {
          state = rememberStory(state, sectionId, here, Date.now());
          save(state);
        }
        if (!readEnough(state, sectionId)) return;
      }
      if (!mayInvite(state, Date.now())) return;
      setInvite(true);
      onEvent?.({ name: "invited", placement });
    });
    // One decision per page: a parent re-rendering must not invite again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placement, sectionId]);

  const href = placement === "account" ? alertsAccountUrl(slug) : alertsUrl(slug, path);
  const opened = () => onEvent?.({ name: "opened", placement });

  if (placement === "account") {
    return <section className="sm-reader-alerts" aria-labelledby={titleId}>
      <h2 id={titleId}>Alerts</h2>
      <p>Short notices in your browser. Choose any of our papers, at most one alert a day, off whenever you like.</p>
      <a className="sm-reader-alerts__button" href={href} onClick={opened}>Manage alerts</a>
    </section>;
  }
  if (invite && !on) {
    return <section className="sm-reader-alerts sm-reader-alerts--invite" aria-labelledby={titleId}>
      <h2 id={titleId}>{placement === "newsletter" ? "Want the big stories sooner?" : `Following ${section?.name ?? name}?`}</h2>
      <p>Get an alert from {name} when there’s a story worth stopping for. At most one a day, and nothing overnight.</p>
      <div className="sm-reader-alerts__actions">
        <a className="sm-reader-alerts__button" href={href} onClick={opened}>Get alerts</a>
        <button type="button" className="sm-reader-alerts__later" onClick={() => { save(declined(load(), Date.now())); setInvite(false); onEvent?.({ name: "declined", placement }); }}>Not now</button>
      </div>
    </section>;
  }
  if (placement === "newsletter") return null;
  return <p className="sm-reader-alerts sm-reader-alerts--quiet">
    <a href={href} onClick={opened}><Bell />{on ? "Your alerts" : `Get ${name} alerts`}</a>
  </p>;
}
