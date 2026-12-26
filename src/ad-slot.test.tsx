// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { AdSlot, AdUnit } from "./ad-slot";
import { AD_FORMAT_KEYS, AD_ABOUT_SENTENCE, type AdDelivery, type AdFormatKey, type AdPlan } from "./ads";
import { newShowingId, observeAdUnits, stampAdLinks } from "./ads-observe";

const DELIVERY = "0192f8a0-1234-7abc-8def-0123456789ab";
const DESTINATION = "https://mergeyard.com/?utm_source=paper";
function delivery(format: AdFormatKey, image = true): AdDelivery {
  return {
    delivery_id: DELIVERY,
    flight_id: "f1",
    creative_id: "c1",
    revision: 3,
    format,
    label: format === "partner_footer" ? "sponsored" : "advertisement",
    href: `/go/${DELIVERY}`,
    about: { advertiser: "MergeYard" },
    content: {
      advertiser: "MergeYard",
      headline: "Support that lives inside Zendesk & Slack",
      description: "Shared inboxes, SLAs and reporting for teams who answer customers all day long.",
      cta: "See MergeYard",
      link_label: "Built on napsite.com",
      logo: { url: "https://cdn.example.com/logo.png", width: 128, height: 128 },
      image: image
        ? { url: "https://cdn.example.com/pic.jpg", width: 900, height: 600, alt: "Product screenshot" }
        : null,
    },
  };
}
const plan: AdPlan = {
  status: "ok",
  plan_id: "p",
  policy_snapshot_at: "2026-10-29T00:00:00Z",
  deliveries: { leaderboard: delivery("band") },
  empty: ["sidebar"],
};

describe("AdSlot", () => {
  it("renders nothing for an empty or missing placement", () => {
    expect(renderToStaticMarkup(<AdSlot plan={plan} placement="sidebar" />)).toBe("");
    expect(renderToStaticMarkup(<AdSlot plan={null} placement="leaderboard" />)).toBe("");
  });
  it("keeps publisher inquiries separate from the creative and its signed click route", () => {
    const link = <a href="/advertise">Advertise here</a>;
    const render = (ad: AdDelivery) => renderToStaticMarkup(
      <AdSlot plan={{ ...plan, deliveries: { leaderboard: ad } }} placement="leaderboard" inquiryLink={link} />
    );
    expect(renderToStaticMarkup(<AdSlot plan={plan} placement="sidebar" inquiryLink={link} />)).toBe("");
    for (const format of AD_FORMAT_KEYS) {
      const ad = delivery(format);
      for (const kind of ["house", "direct"] as const) {
        ad.about.kind = kind;
        const unit = document.createElement("div");
        unit.innerHTML = render(ad);
        expect(unit.querySelectorAll('.sm-ad-bar > a[href="/advertise"]')).toHaveLength(1);
        expect(unit.querySelectorAll('.sm-ad-about .sm-ad-panel a[href="/advertise"]')).toHaveLength(1);
        expect(unit.querySelector(".sm-ad-creative")?.getAttribute("href")).toBe(ad.href);
        expect(unit.querySelector(".sm-ad-about")?.textContent).toContain(kind === "house" ? "common ownership" : AD_ABOUT_SENTENCE);
      }
    }
  });
  it.each(AD_FORMAT_KEYS)("renders %s with and without an image, labeled, via /go only", (format) => {
    for (const withImage of [true, false]) {
      const html = renderToStaticMarkup(<AdUnit delivery={delivery(format, withImage)} placement="leaderboard" />);
      expect(html).toContain(`class="sm-ad sm-ad--${format}`);
      expect(html).toContain(`data-ad-delivery="${DELIVERY}"`);
      expect(html).toContain(`data-ad-format="${format}"`);
      expect(html).toContain(`aria-label="${format === "partner_footer" ? "Sponsored" : "Advertisement"}: MergeYard"`);
      expect(html).toContain(format === "partner_footer" ? ">Sponsored<" : ">Advertisement<");
      expect(html).toContain(`href="/go/${DELIVERY}"`);
      expect(html).not.toContain(DESTINATION);
      expect(html).not.toContain("mergeyard.com");
      expect(html).toContain('rel="sponsored noopener"');
      expect(html).toContain('referrerPolicy="no-referrer"');
      expect(html).toContain(AD_ABOUT_SENTENCE.replace("'", "&#x27;"));
      expect(html).toContain('action="/api/ads/report"');
      expect(html).toContain(`name="delivery_id" value="${DELIVERY}"`);
      expect(html).toContain(`data-ad-hide="${DELIVERY}"`);
      const showsImage = withImage && !["partner_footer", "credit_line"].includes(format);
      expect(html.includes("sm-ad-image")).toBe(showsImage);
      if (showsImage) expect(html).toContain('width="900" height="600"');
      expect(html.includes("sm-ad--with-image")).toBe(showsImage);
      // Without a brand kit the unit is typographic in the default (NapSite) palette, written inline.
      expect(html).toContain("sm-ad--typographic");
      // The footer is the light variant of the same kit: light field, brand surface as ink.
      expect(html).toContain(format === "partner_footer" ? "--sm-ad-bg:#edf1ed;--sm-ad-fg:#173d32" : "--sm-ad-bg:#173d32;--sm-ad-fg:#ffffff");
    }
  });
  it("uses a typographic mark when there is no logo and marks wide logos", () => {
    const d = delivery("band", false);
    d.content.logo = null;
    expect(renderToStaticMarkup(<AdUnit delivery={d} placement="x" />)).toContain('sm-ad-logo sm-ad-logo--mark');
    d.content.logo = { url: "https://cdn.example.com/w.png", width: 400, height: 100 };
    expect(renderToStaticMarkup(<AdUnit delivery={d} placement="x" />)).toContain("sm-ad-logo--wide");
  });
  it("escapes creative text", () => {
    const d = delivery("band");
    d.content.headline = '<img src=x onerror=alert(1)> "quoted"';
    const html = renderToStaticMarkup(<AdUnit delivery={d} placement="x" />);
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x");
  });
});

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  elements = new Set<Element>();
  constructor(public callback: IntersectionObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe(el: Element) { this.elements.add(el); }
  unobserve(el: Element) { this.elements.delete(el); }
  disconnect() { this.elements.clear(); }
  emit(el: Element, ratio: number) {
    this.callback(
      [{ target: el, isIntersecting: ratio > 0, intersectionRatio: ratio } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

describe("ad measurement", () => {
  let stop: () => void;
  beforeEach(() => {
    vi.useFakeTimers();
    FakeIntersectionObserver.instances = [];
    (window as unknown as { IntersectionObserver: unknown }).IntersectionObserver = FakeIntersectionObserver;
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.body.innerHTML = renderToStaticMarkup(<AdUnit delivery={delivery("band")} placement="leaderboard" />);
  });
  afterEach(() => {
    stop?.();
    vi.useRealTimers();
    document.body.innerHTML = "";
  });
  it("emits one impression on attach and one view after a continuous visible second", () => {
    const track = vi.fn();
    stop = observeAdUnits(track);
    expect(track).toHaveBeenCalledTimes(1);
    const showing = track.mock.calls[0][0].properties.showing_id;
    expect(showing).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(track.mock.calls[0][0]).toEqual({
      event_name: "ad_impression",
      properties: { delivery_id: DELIVERY, placement: "leaderboard", format: "band", measurement_version: 2, measurable: true, showing_id: showing },
    });
    const io = FakeIntersectionObserver.instances[0];
    const unit = document.querySelector("[data-ad-delivery]")!;
    io.emit(unit, 0.6);
    vi.advanceTimersByTime(600);
    io.emit(unit, 0.2);
    vi.advanceTimersByTime(1000);
    expect(track).toHaveBeenCalledTimes(1);
    io.emit(unit, 0.9);
    vi.advanceTimersByTime(999);
    expect(track).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(track).toHaveBeenCalledTimes(2);
    expect(track.mock.calls[1][0].event_name).toBe("ad_viewed");
    expect(track.mock.calls[1][0].properties.showing_id).toBe(showing);
    io.emit(unit, 0.2);
    io.emit(unit, 0.9);
    vi.advanceTimersByTime(1500);
    expect(track).toHaveBeenCalledTimes(2);
  });
  it("names the showing in the unit's links only around a real input event", () => {
    const track = vi.fn();
    const links = () => Array.from(document.querySelectorAll<HTMLAnchorElement>(`a[href^="/go/${DELIVERY}"]`), (a) => a.getAttribute("href")!);
    const named = () => links().map((href) => new URL(href, "https://paper.example").searchParams.get("v"));
    const unit = () => document.querySelector("[data-ad-delivery]")!;
    const all = (value: string | null) => named().map(() => value);
    expect(links().length).toBeGreaterThan(0);
    stop = observeAdUnits(track, document, () => true);
    const showing = track.mock.calls[0][0].properties.showing_id as string;
    // Shown and reported, and the page's links still say nothing: a program that copies them has no showing.
    expect(named()).toEqual(all(null));
    const touch = (type: string, x = 100, y = 100) =>
      Object.assign(new Event(type, { bubbles: true }), { touches: type === "touchend" ? [] : [{ clientX: x, clientY: y }] });
    // Moving the pointer over the unit is not a click.
    unit().dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    unit().dispatchEvent(new MouseEvent("mouseover", { bubbles: true }));
    unit().dispatchEvent(new Event("pointerdown", { bubbles: true }));
    expect(named()).toEqual(all(null));
    // Scrolling with a finger that starts on the unit is not one either.
    unit().dispatchEvent(touch("touchstart"));
    vi.advanceTimersByTime(120);
    unit().dispatchEvent(touch("touchmove", 100, 140));
    vi.advanceTimersByTime(2000);
    expect(named()).toEqual(all(null));
    // A quick tap ends before the hold; the click that follows it is one.
    unit().dispatchEvent(touch("touchstart"));
    vi.advanceTimersByTime(90);
    unit().dispatchEvent(touch("touchend"));
    vi.advanceTimersByTime(2000);
    expect(named()).toEqual(all(null));
    unit().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(named()).toEqual(all(showing));
    // The reader stayed on the page (a new tab): a minute later the links are as rendered.
    vi.advanceTimersByTime(59999);
    expect(named()).toEqual(all(showing));
    vi.advanceTimersByTime(1);
    expect(named()).toEqual(all(null));
    expect(links().every((href) => !href.includes("v="))).toBe(true);
    // A mouse press (a drag reads the address next), a middle click and a context menu each name it again.
    for (const event of [
      new MouseEvent("mousedown", { bubbles: true, button: 0 }),
      new MouseEvent("mousedown", { bubbles: true, button: 1 }),
      new MouseEvent("auxclick", { bubbles: true, button: 1 }),
      new MouseEvent("contextmenu", { bubbles: true }),
    ]) {
      unit().dispatchEvent(event);
      expect(named()).toEqual(all(showing));
      vi.advanceTimersByTime(60000);
      expect(named()).toEqual(all(null));
    }
    // A held finger trembles a few pixels; the hold still names it.
    unit().dispatchEvent(touch("touchstart"));
    vi.advanceTimersByTime(150);
    unit().dispatchEvent(touch("touchmove", 104, 97));
    vi.advanceTimersByTime(199);
    expect(named()).toEqual(all(null));
    vi.advanceTimersByTime(1);
    expect(named()).toEqual(all(showing));
    // The framework replaces the unit's nodes: the next click names the same showing, with no second impression.
    unit().querySelectorAll("a").forEach((a) => a.setAttribute("href", `/go/${DELIVERY}?to=abc&s=def`));
    unit().dispatchEvent(new MouseEvent("click", { bubbles: true }));
    expect(links()).toEqual(links().map(() => `/go/${DELIVERY}?to=abc&s=def&v=${showing}`));
    expect(track).toHaveBeenCalledTimes(1);
    // Stopping leaves the links as rendered.
    stop();
    expect(links().every((href) => !href.includes("v="))).toBe(true);
    // Another page view of the same stored copy has its own showing.
    document.body.innerHTML = renderToStaticMarkup(<AdUnit delivery={delivery("band")} placement="leaderboard" />);
    const second = vi.fn();
    stop = observeAdUnits(second, document, () => true);
    expect(second.mock.calls[0][0].properties.showing_id).not.toBe(showing);
  });
  it("reports a unit once however often its host re-renders with a new track function", async () => {
    vi.useRealTimers();
    const { render: mount, cleanup } = await import("@testing-library/react");
    const { AdsMetrics } = await import("./ads-metrics");
    const first = vi.fn();
    const second = vi.fn();
    const view = mount(<AdsMetrics track={first} />);
    expect(first).toHaveBeenCalledTimes(1);
    view.rerender(<AdsMetrics track={second} />);
    view.rerender(<AdsMetrics track={(event) => second(event)} />);
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).not.toHaveBeenCalled();
    // A unit added later is reported through the latest function, with its own showing.
    const other = "0192f8a0-1234-7abc-8def-0123456789ff";
    const added = document.createElement("div");
    added.setAttribute("data-ad-delivery", other);
    document.body.appendChild(added);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second).toHaveBeenCalledTimes(1);
    expect(second.mock.calls[0][0].properties.delivery_id).toBe(other);
    expect(second.mock.calls[0][0].properties.showing_id).not.toBe(first.mock.calls[0][0].properties.showing_id);
    cleanup();
    stop = () => {};
  });
  it("ignores input events a page script made up", () => {
    const track = vi.fn();
    stop = observeAdUnits(track);
    const unit = document.querySelector("[data-ad-delivery]")!;
    unit.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    (unit.querySelector("a") as HTMLAnchorElement).addEventListener("click", (e) => e.preventDefault());
    (unit.querySelector("a") as HTMLAnchorElement).click();
    unit.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true }));
    unit.dispatchEvent(new Event("touchstart", { bubbles: true }));
    vi.advanceTimersByTime(5000);
    expect(Array.from(document.querySelectorAll("a"), (a) => a.getAttribute("href")).some((href) => href!.includes("v="))).toBe(false);
  });
  it("stamps only the unit's own counted links", () => {
    const other = "0192f8a0-1234-7abc-8def-0123456789ff";
    document.body.innerHTML = `<div data-ad-delivery="${DELIVERY.toUpperCase()}">
      <a id="main" href="/go/${DELIVERY}?to=x&s=y#top">ad</a>
      <a id="direct" href="/go/${DELIVERY}?to=x&s=y&direct=1">pricing</a>
      <a id="other" href="/go/${other}">another unit</a>
      <a id="policy" href="/advertising">policy</a>
      <a id="outside" href="https://example.com/go/${DELIVERY}">elsewhere</a>
      <a id="odd" href="/go/${DELIVERY}/extra">odd</a>
    </div>`;
    const unit = document.querySelector("[data-ad-delivery]")!;
    const id = "0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d";
    stampAdLinks(unit, id);
    stampAdLinks(unit, id);
    const href = (name: string) => document.getElementById(name)!.getAttribute("href");
    expect(href("main")).toBe(`/go/${DELIVERY}?to=x&s=y&v=${id}#top`);
    expect(href("direct")).toBe(`/go/${DELIVERY}?to=x&s=y&direct=1`);
    expect(href("other")).toBe(`/go/${other}`);
    expect(href("policy")).toBe("/advertising");
    expect(href("outside")).toBe(`https://example.com/go/${DELIVERY}`);
    expect(href("odd")).toBe(`/go/${DELIVERY}/extra`);
    // A later showing replaces an earlier one, never adds a second.
    stampAdLinks(unit, "11111111-2222-4333-8444-555555555555");
    expect(href("main")).toBe(`/go/${DELIVERY}?to=x&s=y&v=11111111-2222-4333-8444-555555555555#top`);
    // Taking it out leaves the link as it was rendered.
    stampAdLinks(unit, null);
    stampAdLinks(unit, null);
    expect(href("main")).toBe(`/go/${DELIVERY}?to=x&s=y#top`);
    expect(href("direct")).toBe(`/go/${DELIVERY}?to=x&s=y&direct=1`);
  });
  it("makes a showing without randomUUID and none without a random source", () => {
    const real = globalThis.crypto;
    try {
      Object.defineProperty(globalThis, "crypto", { configurable: true, value: { getRandomValues: (a: Uint8Array) => real.getRandomValues(a) } });
      const made = newShowingId();
      expect(made).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
      expect(newShowingId()).not.toBe(made);
      Object.defineProperty(globalThis, "crypto", { configurable: true, value: undefined });
      expect(newShowingId()).toBeNull();
      const track = vi.fn();
      stop = observeAdUnits(track);
      expect(track.mock.calls[0][0].properties).not.toHaveProperty("showing_id");
      expect(document.querySelector(`a[href^="/go/"]`)!.getAttribute("href")).not.toContain("v=");
    } finally {
      Object.defineProperty(globalThis, "crypto", { configurable: true, value: real });
    }
  });
  it("marks impressions unmeasurable and never emits a view without an IntersectionObserver", () => {
    delete (window as unknown as { IntersectionObserver?: unknown }).IntersectionObserver;
    const track = vi.fn();
    stop = observeAdUnits(track);
    expect(track).toHaveBeenCalledTimes(1);
    expect(track.mock.calls[0][0].properties.measurable).toBe(false);
    vi.advanceTimersByTime(5000);
    expect(track).toHaveBeenCalledTimes(1);
    expect(FakeIntersectionObserver.instances).toHaveLength(0);
  });
  it("does not count a hidden tab and removes a unit on hide", () => {
    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    const track = vi.fn();
    stop = observeAdUnits(track);
    expect(track).not.toHaveBeenCalled();
    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    document.dispatchEvent(new Event("visibilitychange"));
    expect(track).toHaveBeenCalledTimes(1);
    (document.querySelector("[data-ad-hide]") as HTMLButtonElement).click();
    expect(document.querySelector("[data-ad-delivery]")).toBeNull();
  });
});

describe("brand kit rendering", () => {
  const kit = {
    surface: "#0b1d33", ink: "#ffffff", ink_muted: "#c9d3e3", accent: "#f4ecdf", on_accent: "#0b1d33",
    wordmark: { text: "MergeYard", mark: "." }, eyebrow: "Customer support", context: "Lazy Tensor readers get 30 days free",
  };
  const sealedSecondary = { label: "See pricing", href: `/go/${DELIVERY}?to=aHR0cHM6Ly9tZXJnZXlhcmQuY29tL3ByaWNpbmc&s=c2ln&direct=1` };
  const render = (d: AdDelivery) => renderToStaticMarkup(<AdUnit delivery={d} placement="leaderboard" />);
  it("draws the wordmark, eyebrow with a 24px mark, context and the inline palette", () => {
    const html = render({ ...delivery("band", false), brand: kit });
    expect(html).toContain("sm-ad--wordmark");
    expect(html).toContain('class="sm-ad-wordmark">MergeYard<span class="sm-ad-wordmark-mark">.</span>');
    expect(html).toContain('class="sm-ad-eyebrow"');
    expect(html).toContain('width="24" height="24"');
    expect(html).toContain(">Customer support<");
    expect(html).toContain(">Lazy Tensor readers get 30 days free<");
    expect(html).not.toContain("sm-ad-logo--tile");
    expect(html).toContain("--sm-ad-bg:#0b1d33;--sm-ad-fg:#ffffff;--sm-ad-fg-muted:#c9d3e3;--sm-ad-accent:#f4ecdf;--sm-ad-cta-bg:#f4ecdf;--sm-ad-cta-fg:#0b1d33");
    expect(html).toContain("--sm-ad-scrim:rgba(11, 29, 51, 0.94)");
  });
  it("uses the light footer palette for partner_footer: brand surface as ink, accent CTA inverted", () => {
    const html = render({ ...delivery("partner_footer", false), brand: kit });
    expect(html).toContain("--sm-ad-bg:#edf1ed;--sm-ad-fg:#0b1d33;");
    expect(html).toContain("--sm-ad-cta-bg:#0b1d33;--sm-ad-cta-fg:#ffffff");
  });
  it("renders the secondary link only as the sealed direct route, never a raw URL", () => {
    const html = render({ ...delivery("band", false), brand: { ...kit, secondary: sealedSecondary } });
    expect(html).toContain(`class="sm-ad-secondary" href="/go/${DELIVERY}?to=aHR0cHM6Ly9tZXJnZXlhcmQuY29tL3ByaWNpbmc&amp;s=c2ln&amp;direct=1"`);
    expect(html).toContain(">See pricing</a>");
    expect(html).not.toContain("mergeyard.com");
    expect(render({ ...delivery("band", false), brand: { ...kit, secondary: { label: "See pricing", url: "https://mergeyard.com/pricing" } } })).not.toContain("sm-ad-secondary");
    expect(render({ ...delivery("band", false), brand: { ...kit, secondary: { label: "See pricing", href: `/go/${DELIVERY}?to=x&s=y` } } })).not.toContain("sm-ad-secondary");
    expect(render({ ...delivery("band", false), brand: { ...kit, secondary: { label: "See pricing", href: "https://evil.example/" } } })).not.toContain("sm-ad-secondary");
  });
  it("falls back to the logo tile and advertiser name without a wordmark", () => {
    const html = render({ ...delivery("band", false), brand: { ...kit, wordmark: null } });
    expect(html).toContain("sm-ad--logo");
    expect(html).toContain("sm-ad-logo--tile");
    expect(html).toContain('class="sm-ad-advertiser">MergeYard<');
  });
  it("renders two-level ownership disclosure inside the About panel for house advertisements", () => {
    const html = render({
      ...delivery("column", false),
      about: {
        advertiser: "ScaleMule",
        kind: "house",
        disclosure: "This is a house advertisement for ScaleMule, which shares common ownership with Lazy Tensor.",
      },
      brand: {
        surface: "#0f172a",
        ink: "#ffffff",
        ink_muted: "#cbd5e1",
        accent: "#f59e0b",
        on_accent: "#0f172a",
        wordmark: { text: "ScaleMule" },
        eyebrow: "Production AI Infrastructure",
      },
    });
    expect(html).toContain("<strong>About this advertisement</strong>");
    expect(html).toContain("This is a house advertisement for ScaleMule, which shares common ownership with Lazy Tensor.");
    expect(html).toContain("Advertising and editorial content are managed separately. This placement does not represent an editorial endorsement.");
    expect(html).toContain("Advertising &amp; editorial independence");
  });
});

describe("photo and artwork modes", () => {
  const img = (width: number, height: number, name: string) => ({ url: `https://cdn.example.com/${name}`, width, height, alt: "" });
  const photoContent = (format: AdFormatKey) => ({
    ...delivery(format, false),
    content: { ...delivery(format, false).content, mode: "photo" as const, image: img(900, 600, "sq.jpg"), image_wide: img(1200, 420, "wide.jpg"), image_tall: img(300, 400, "tall.jpg"), focal: { x: 0.25, y: 0.8 } },
  });
  const render = (d: AdDelivery, eager = false) => renderToStaticMarkup(<AdUnit delivery={d} placement="leaderboard" eager={eager} />);
  it("photo mode: the format's photograph fills the unit with the focal point, copy on the panel, one link", () => {
    const band = render(photoContent("band"), true);
    expect(band).toContain("sm-ad--photo");
    expect(band).toContain('class="sm-ad-photo"');
    expect(band).toContain("wide.jpg");
    expect(band).toContain('loading="eager"');
    expect(band).toContain("object-position:25% 80%");
    expect(band).toContain("sm-ad-panel-copy");
    expect(band.match(/<a /g)?.length).toBe(2); // the creative and the policy link in the About panel
    expect(render(photoContent("column"))).toContain("tall.jpg");
    expect(render(photoContent("inline_card"))).toContain("sq.jpg");
    const noPhoto = { ...delivery("band", false), content: { ...delivery("band", false).content, mode: "photo" as const } };
    expect(render(noPhoto)).toContain("sm-ad--typographic");
  });
  it("artwork mode: finished art at the box with the headline as alt, a mobile variant, an optional CTA strip, and fallbacks", () => {
    const art = {
      ...delivery("band", false),
      content: {
        ...delivery("band", false).content, mode: "artwork" as const, artwork_cta: true,
        artwork: { band: img(1200, 280, "band.png"), band_mobile: img(360, 360, "band-m.png"), column: img(300, 520, "col.png") },
      },
    };
    const html = render(art, true);
    expect(html).toContain("sm-ad--artwork");
    expect(html).toContain('class="sm-ad-art sm-ad-art--desktop" src="https://cdn.example.com/band.png" alt="Support that lives inside Zendesk &amp; Slack" width="1200" height="280" loading="eager"');
    expect(html).toContain('class="sm-ad-art sm-ad-art--mobile" src="https://cdn.example.com/band-m.png"');
    expect(html).toContain("sm-ad-artwork--responsive");
    expect(html).toContain('class="sm-ad-strip">See MergeYard<');
    expect(html).not.toContain("sm-ad-headline");
    expect(render({ ...art, content: { ...art.content, artwork_cta: false } })).not.toContain("sm-ad-strip");
    // Column has art; inline_card has none and no photo → typographic; with a photo → photo.
    expect(render({ ...art, format: "column" })).toContain("col.png");
    expect(render({ ...art, format: "inline_card" })).toContain("sm-ad--typographic");
    expect(render({ ...art, format: "inline_card", content: { ...art.content, image: img(900, 600, "sq.jpg") } })).toContain("sm-ad--photo");
    expect(render({ ...art, format: "credit_line" })).toContain("sm-ad--typographic");
  });
});

it("keeps playback outside the measured link and falls back to a still without a player", () => {
  const unit = delivery("column");
  unit.about.kind = "house";
  unit.content.mode = "photo";
  unit.content.video = { url: `https://api.scalemule.com/v1/videos/${DELIVERY}/playlist.m3u8`, width: 1080, height: 1920, seconds: 11 };
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(<AdUnit delivery={unit} placement="sidebar" videoPlayer={<button>Unmute</button>} />);
  expect(host.querySelector(".sm-ad-photo button")?.closest("a")).toBeNull();
  expect(host.querySelector("a.sm-ad-panel-copy")?.getAttribute("href")).toBe(unit.href);
  host.innerHTML = renderToStaticMarkup(<AdUnit delivery={unit} placement="sidebar" />);
  expect(host.querySelector("a .sm-ad-photo")).toBeTruthy();
});
