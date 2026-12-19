/**
 * Browser measurement for advertising units (ADR section 7.3) and the
 * "Hide on this page" control. Pure DOM helpers; `<AdsMetrics>` mounts them.
 *
 * `ad_impression`: the unit is attached and the page has been visible at
 * least once. `ad_viewed`: at least 50% of the unit visible for one continuous
 * second in a visible tab. Both once per delivery. Clicks are recorded by the
 * server redirect, never from here. Nothing is stored on the device.
 *
 * A showing: when a unit is first shown, this page view makes one random
 * identifier for it, reports it with the impression and writes it into the
 * unit's `/go/` links as `v`. A stored page gives every reader the same
 * delivery and anyone can request a delivery's link, so the ad service counts
 * a click only when the link names a showing some browser reported. The
 * identifier is held in memory for this page view and says nothing about the
 * reader.
 */

export const AD_MEASUREMENT_VERSION = 2;
export const AD_VIEW_THRESHOLD = 0.5;
export const AD_VIEW_DWELL_MS = 1000;

export type AdTrackEvent = {
  event_name: "ad_impression" | "ad_viewed";
  properties: {
    delivery_id: string;
    placement: string | null;
    format: string | null;
    measurement_version: number;
    /** Viewability could be observed: IntersectionObserver exists and the unit is in a visible document. */
    measurable: boolean;
    /** This page view's showing of the unit. Absent only where the browser has no random source. */
    showing_id?: string;
  };
};

export type AdsMetricsProps = {
  /** The paper's own `trackEvent`; it decides tier, transport and consent. */
  track: (event: AdTrackEvent) => unknown;
  /** Skip observation entirely (for example when measurement is off). */
  enabled?: boolean;
};

export function adUnitProperties(element: Element, measurable: boolean, showing?: string | null): AdTrackEvent["properties"] {
  return {
    delivery_id: element.getAttribute("data-ad-delivery") || "",
    placement: element.getAttribute("data-ad-placement"),
    format: element.getAttribute("data-ad-format"),
    measurement_version: AD_MEASUREMENT_VERSION,
    measurable,
    ...(showing ? { showing_id: showing } : {}),
  };
}

/** A random identifier for one showing, or null where the browser cannot make one. */
export function newShowingId(): string | null {
  const source = globalThis.crypto;
  if (!source) return null;
  if (typeof source.randomUUID === "function") return source.randomUUID();
  if (typeof source.getRandomValues !== "function") return null;
  const bytes = source.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/**
 * Write the showing into the unit's tracked links. The secondary `direct=1`
 * link is never counted and is left as rendered. Safe to repeat.
 */
export function stampAdLinks(unit: Element, showing: string, base = "https://unit.invalid"): void {
  const delivery = (unit.getAttribute("data-ad-delivery") || "").toLowerCase();
  if (!delivery) return;
  unit.querySelectorAll("a[href]").forEach((link) => {
    const raw = link.getAttribute("href") || "";
    if (!raw.startsWith("/go/")) return;
    let url: URL;
    try {
      url = new URL(raw, base);
    } catch {
      return;
    }
    if (url.pathname.toLowerCase() !== `/go/${delivery}` || url.searchParams.get("direct") === "1") return;
    if (url.searchParams.get("v") === showing) return;
    url.searchParams.set("v", showing);
    link.setAttribute("href", url.pathname + url.search + url.hash);
  });
}

export function observeAdUnits(
  track: AdsMetricsProps["track"],
  root: Document = document,
): () => void {
  const impressed = new Set<string>();
  const showings = new Map<string, string>();
  const viewed = new Set<string>();
  const visible = new Set<Element>();
  const timers = new Map<Element, number>();
  const observed = new Set<Element>();

  const id = (el: Element) => el.getAttribute("data-ad-delivery") || "";
  const hasObserver = "IntersectionObserver" in window;
  const measurable = (el: Element) => hasObserver && el.isConnected && root.visibilityState === "visible";

  function impression(el: Element) {
    const key = id(el);
    if (!key || impressed.has(key) || root.visibilityState !== "visible") return;
    impressed.add(key);
    const showing = newShowingId();
    if (showing) showings.set(key, showing);
    void track({ event_name: "ad_impression", properties: adUnitProperties(el, measurable(el), showing) });
  }
  /** The framework may replace a unit's nodes, so its links are stamped on every pass. */
  function stamp(el: Element) {
    const showing = showings.get(id(el));
    if (showing) stampAdLinks(el, showing);
  }
  function cancel(el: Element) {
    const timer = timers.get(el);
    if (timer !== undefined) window.clearTimeout(timer);
    timers.delete(el);
  }
  function start(el: Element) {
    const key = id(el);
    if (!key || viewed.has(key) || timers.has(el) || root.visibilityState !== "visible") return;
    timers.set(
      el,
      window.setTimeout(() => {
        timers.delete(el);
        if (visible.has(el) && measurable(el) && !viewed.has(key)) {
          viewed.add(key);
          void track({ event_name: "ad_viewed", properties: adUnitProperties(el, true, showings.get(key)) });
        }
      }, AD_VIEW_DWELL_MS),
    );
  }

  const io =
    hasObserver
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              if (entry.isIntersecting && entry.intersectionRatio >= AD_VIEW_THRESHOLD) {
                visible.add(entry.target);
                start(entry.target);
              } else {
                visible.delete(entry.target);
                cancel(entry.target);
              }
            }
          },
          { threshold: [0, AD_VIEW_THRESHOLD] },
        )
      : null;

  function observe() {
    root.querySelectorAll("[data-ad-delivery]").forEach((el) => {
      impression(el);
      stamp(el);
      if (io && !observed.has(el)) {
        observed.add(el);
        io.observe(el);
      }
    });
  }
  function onVisibility() {
    if (root.visibilityState === "visible") {
      observe();
      visible.forEach(start);
    } else {
      timers.forEach((_, el) => cancel(el));
    }
  }
  /** Just before a link can be followed (pointer, touch, keyboard, context menu), make sure it names the showing. */
  function onIntent(event: Event) {
    const unit = (event.target as Element | null)?.closest?.("[data-ad-delivery]");
    if (!unit) return;
    impression(unit);
    stamp(unit);
  }
  function onClick(event: Event) {
    const target = event.target as Element | null;
    const button = target?.closest?.("[data-ad-hide]");
    if (!button) return;
    const unit = button.closest("[data-ad-delivery]");
    if (unit) {
      cancel(unit);
      visible.delete(unit);
      io?.unobserve(unit);
      unit.remove();
    }
  }

  observe();
  const mo = "MutationObserver" in window ? new MutationObserver(observe) : null;
  mo?.observe(root.body, { childList: true, subtree: true });
  root.addEventListener("visibilitychange", onVisibility);
  root.addEventListener("click", onClick);
  const intents = ["pointerdown", "touchstart", "keydown", "contextmenu", "auxclick"] as const;
  intents.forEach((name) => root.addEventListener(name, onIntent, { capture: true, passive: true }));
  return () => {
    mo?.disconnect();
    io?.disconnect();
    timers.forEach((_, el) => cancel(el));
    root.removeEventListener("visibilitychange", onVisibility);
    root.removeEventListener("click", onClick);
    intents.forEach((name) => root.removeEventListener(name, onIntent, { capture: true }));
  };
}

