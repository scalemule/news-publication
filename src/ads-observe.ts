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
 * identifier for it and reports it with the impression. A stored page gives
 * every reader the same delivery and anyone can request a delivery's link, so
 * the ad service counts a click only when the link names a showing some
 * browser reported.
 *
 * The identifier is written into the unit's `/go/` links as `v` only when a
 * real input event lands on the unit: a mouse press, a click (pointer, touch
 * or keyboard), a middle click, a context menu or a long press. It is taken
 * out again a minute later. Programs copy every link they find on a page, before and
 * after its scripts run, and request them for weeks; a link they copy names no
 * showing. This works the same in every browser, which fetch metadata does
 * not: Safari sends no "a person started this" flag.
 *
 * The identifier is held in memory for this page view and says nothing about
 * the reader.
 */

export const AD_MEASUREMENT_VERSION = 2;
export const AD_VIEW_THRESHOLD = 0.5;
export const AD_VIEW_DWELL_MS = 1000;
/** A touch held this long on a unit is about to open the link menu. */
export const AD_LONG_PRESS_MS = 350;
/** A held finger never stays perfectly still; past this many pixels it is a scroll. */
export const AD_LONG_PRESS_SLOP_PX = 10;
/** How long a link keeps its showing after an input event that did not leave the page. */
export const AD_LINK_STAMP_MS = 60000;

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
 * Write the showing into the unit's tracked links, or take it out with
 * `null`. The secondary `direct=1` link is never counted and is left as
 * rendered. Safe to repeat.
 */
export function stampAdLinks(unit: Element, showing: string | null, base = "https://unit.invalid"): void {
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
    if (showing) url.searchParams.set("v", showing);
    else url.searchParams.delete("v");
    link.setAttribute("href", url.pathname + url.search + url.hash);
  });
}

export function observeAdUnits(
  track: AdsMetricsProps["track"],
  root: Document = document,
  /** Tests dispatch their own events; a browser's real ones are `isTrusted`. */
  real: (event: Event) => boolean = (event) => event.isTrusted,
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
  const stamped = new Map<Element, number>();
  const presses = new Map<Element, { timer: number; x: number; y: number }>();
  /** A real input event landed on the unit: its links name the showing for the next minute. */
  function stamp(el: Element) {
    impression(el);
    const showing = showings.get(id(el));
    if (!showing) return;
    stampAdLinks(el, showing);
    const earlier = stamped.get(el);
    if (earlier !== undefined) window.clearTimeout(earlier);
    stamped.set(
      el,
      window.setTimeout(() => {
        stamped.delete(el);
        stampAdLinks(el, null);
      }, AD_LINK_STAMP_MS),
    );
  }
  function release(el: Element) {
    const press = presses.get(el);
    if (press) window.clearTimeout(press.timer);
    presses.delete(el);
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
  const unitOf = (event: Event) => (event.target as Element | null)?.closest?.("[data-ad-delivery]") ?? null;
  /**
   * The link is about to be followed, opened elsewhere, dragged or copied by a
   * person. A click covers pointer, touch and keyboard; a mouse press comes
   * before a drag reads the address. Moving the pointer over the unit, or
   * scrolling with a finger on it, is none of these.
   */
  function onIntent(event: Event) {
    if (!real(event)) return;
    const unit = unitOf(event);
    if (unit) stamp(unit);
  }
  const point = (event: Event) => {
    const touch = (event as TouchEvent).touches?.[0];
    return touch ? { x: touch.clientX, y: touch.clientY } : null;
  };
  /** A touch counts once it has been held in place: the link menu is about to open. */
  function onTouch(event: Event) {
    const unit = unitOf(event);
    if (!unit) return;
    if (event.type === "touchmove") {
      const press = presses.get(unit);
      const at = point(event);
      if (press && at && Math.hypot(at.x - press.x, at.y - press.y) <= AD_LONG_PRESS_SLOP_PX) return;
    }
    release(unit);
    if (event.type !== "touchstart" || !real(event)) return;
    const at = point(event) ?? { x: 0, y: 0 };
    presses.set(unit, {
      ...at,
      timer: window.setTimeout(() => {
        presses.delete(unit);
        stamp(unit);
      }, AD_LONG_PRESS_MS),
    });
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
  const intents = ["mousedown", "click", "auxclick", "contextmenu"] as const;
  const touches = ["touchstart", "touchmove", "touchend", "touchcancel"] as const;
  intents.forEach((name) => root.addEventListener(name, onIntent, { capture: true }));
  touches.forEach((name) => root.addEventListener(name, onTouch, { capture: true, passive: true }));
  return () => {
    mo?.disconnect();
    io?.disconnect();
    timers.forEach((_, el) => cancel(el));
    root.removeEventListener("visibilitychange", onVisibility);
    root.removeEventListener("click", onClick);
    intents.forEach((name) => root.removeEventListener(name, onIntent, { capture: true }));
    touches.forEach((name) => root.removeEventListener(name, onTouch, { capture: true }));
    stamped.forEach((timer, el) => {
      window.clearTimeout(timer);
      stampAdLinks(el, null);
    });
    presses.forEach((press) => window.clearTimeout(press.timer));
  };
}

