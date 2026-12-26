import { describe, expect, it } from "vitest";
import { AD_COPY_LIMITS, adInsertionPoints, emptyAdPlan, isAdPlan, lengthClass, validateCreativeContent, type AdCreativeDraft, adSensitivity, validateAdBrand, validateAdDelivery, mixHex, footerPalette, artworkFits } from "./ads";
import { measurementTier } from "./ads-tier";
import { measurementConsent } from "./measurement-consent";

const good: AdCreativeDraft = {
  advertiser: "MergeYard",
  headline: "Support that lives inside Zendesk",
  description: "Shared inboxes, SLAs and reporting for teams who answer customers all day.",
  cta: "See MergeYard",
  logo: { url: "https://cdn.example.com/mergeyard.png", width: 128, height: 128 },
  destination_url: "https://mergeyard.com/?utm_source=paper",
};

describe("creative validation", () => {
  it("accepts a complete band creative", () => {
    expect(validateCreativeContent(good, "band")).toEqual({ ok: true, errors: [] });
  });
  it("enforces the copy limits in code points, not bytes", () => {
    const cyrillic = "Я".repeat(AD_COPY_LIMITS.headline);
    expect(validateCreativeContent({ ...good, headline: cyrillic }, "band").ok).toBe(true);
    const emoji = "🙂".repeat(AD_COPY_LIMITS.headline + 1);
    const result = validateCreativeContent({ ...good, headline: emoji }, "band");
    expect(result.errors.map((e) => e.code)).toEqual(["too_long"]);
    expect(validateCreativeContent({ ...good, cta: "Explore Context Fiber →" }, "band").ok).toBe(true);
    const cta = validateCreativeContent({ ...good, cta: "x".repeat(AD_COPY_LIMITS.cta + 1) }, "band");
    expect(cta.errors[0]).toMatchObject({ field: "cta", code: "too_long" });
    const desc = validateCreativeContent({ ...good, description: "д".repeat(121) }, "band");
    expect(desc.errors[0]).toMatchObject({ field: "description", code: "too_long" });
  });
  it("rejects markup, non-HTTPS destinations and missing logos", () => {
    expect(validateCreativeContent({ ...good, headline: "<b>Hi</b>" }, "band").errors[0].code).toBe("markup");
    for (const url of ["http://mergeyard.com", "javascript:alert(1)", "https://u:p@mergeyard.com", "not a url"]) {
      expect(validateCreativeContent({ ...good, destination_url: url }, "band").errors.map((e) => e.code)).toContain("scheme");
    }
    expect(validateCreativeContent({ ...good, logo: null }, "band").errors[0]).toMatchObject({ field: "logo", code: "required" });
  });
  it("applies per-format image rules", () => {
    const square = { url: "https://cdn.example.com/a.jpg", width: 600, height: 600 };
    const wide = { url: "https://cdn.example.com/b.jpg", width: 900, height: 600 };
    expect(validateCreativeContent({ ...good, image: square }, "band").ok).toBe(true);
    expect(validateCreativeContent({ ...good, image: wide }, "band").errors[0].code).toBe("ratio");
    expect(validateCreativeContent({ ...good, image: wide }, "inline_card").ok).toBe(true);
    expect(validateCreativeContent({ ...good, image: square }, "partner_footer").errors[0].code).toBe("ratio");
    expect(validateCreativeContent(good, "showcase").errors[0].code).toBe("image_required");
    expect(validateCreativeContent({ ...good, image: { url: "https://cdn.example.com/s.png", width: 1280, height: 900 } }, "showcase").ok).toBe(true);
  });
  it("credit lines need only an advertiser and a link label", () => {
    expect(validateCreativeContent({ advertiser: "NapSite", headline: "", description: "", cta: "", link_label: "Built on napsite.com" }, "credit_line").ok).toBe(true);
    expect(validateCreativeContent({ advertiser: "NapSite", headline: "", description: "", cta: "", link_label: "x".repeat(41) }, "credit_line").errors[0]).toMatchObject({ field: "link_label", code: "too_long" });
  });
});

describe("length class and insertion points", () => {
  it("classifies short, standard and long pages", () => {
    expect(lengthClass(599, 12)).toBe("short");
    expect(lengthClass(900, 7)).toBe("short");
    expect(lengthClass(900, 12)).toBe("standard");
    expect(lengthClass(1400, 20)).toBe("long");
  });
  it("offers no inline anchor on short pages", () => {
    expect(adInsertionPoints(7)).toEqual([]);
    expect(adInsertionPoints(20, { lengthClass: "short" })).toEqual([]);
  });
  it("starts after paragraph 4, keeps two paragraphs after, and spaces by a screen", () => {
    expect(adInsertionPoints(12)).toEqual(["p4", "p10"]);
    expect(adInsertionPoints(8)).toEqual(["p4"]);
  });
  it("never sits beside a photo or pull quote", () => {
    expect(adInsertionPoints(12, { hasPhotoAt: [4] })).toEqual(["p6"]);
    expect(adInsertionPoints(12, { hasPullQuoteAt: [5] })).toEqual(["p7"]);
    expect(adInsertionPoints(12, { hasPhotoAt: [3] })).toEqual(["p5"]);
  });
});

describe("plan shape", () => {
  it("empty plan is a valid plan with status ok", () => {
    expect(emptyAdPlan().status).toBe("ok");
    expect(isAdPlan(emptyAdPlan())).toBe(true);
    expect(isAdPlan(null)).toBe(false);
    expect(isAdPlan({ plan_id: "x" })).toBe(false);
  });
});

function cookie(preferences: Record<string, unknown>, timestamp = new Date().toISOString()) {
  return `sm_cookie_consent_v1=${encodeURIComponent(JSON.stringify({ version: 1, timestamp, preferences }))}`;
}
const headers = (map: Record<string, string>) => ({ get: (k: string) => map[k.toLowerCase()] ?? null });
const all = { essential: true, functional: true, performance: true, advertising: true };

describe("measurement tier", () => {
  it("is cookieless without a record, with DNT or GPC, or without performance", () => {
    expect(measurementTier(headers({}))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie(all), dnt: "1" }))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie(all), "sec-gpc": "1" }))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie({ ...all, performance: false }) }))).toBe("cookieless");
  });
  it("distinguishes performance from advertising", () => {
    expect(measurementTier(headers({ cookie: cookie({ ...all, advertising: false }) }))).toBe("performance");
    expect(measurementTier(headers({ cookie: cookie(all) }))).toBe("advertising");
  });
  it("treats malformed, stale or future records as cookieless", () => {
    expect(measurementTier(headers({ cookie: "sm_cookie_consent_v1=%7Bnot-json" }))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie({ ...all, advertising: "yes" }) }))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie(all, "2020-01-01T00:00:00Z") }))).toBe("cookieless");
    expect(measurementTier(headers({ cookie: cookie(all, new Date(Date.now() + 3600000).toISOString()) }))).toBe("cookieless");
    const malformedPrimary = `sm_cookie_consent_v1=garbage; napsite_cookie_consent_v1=${cookie(all).split("=")[1]}`;
    expect(measurementTier(headers({ cookie: malformedPrimary }))).toBe("cookieless");
  });
  it("keeps measurementConsent behaviour unchanged", () => {
    expect(measurementConsent(headers({ cookie: cookie(all) }), true)).toBe(true);
    expect(measurementConsent(headers({ cookie: cookie({ ...all, advertising: false }) }), true)).toBe(false);
    expect(measurementConsent(headers({ cookie: cookie({ ...all, advertising: false }) }))).toBe(true);
    expect(measurementConsent(headers({ cookie: cookie({ ...all, performance: false }) }))).toBe(false);
  });
});

describe("adSensitivity", () => {
  it("is unknown when the platform field is absent or malformed", () => {
    expect(adSensitivity(undefined)).toBe("unknown");
    expect(adSensitivity({})).toBe("unknown");
    expect(adSensitivity({ content_safety: null })).toBe("unknown");
    expect(adSensitivity({ content_safety: { classification: "maybe" } })).toBe("unknown");
  });
  it("passes the platform classification through", () => {
    expect(adSensitivity({ content_safety: { classification: "clear", reviewed: false } })).toBe("clear");
    expect(adSensitivity({ content_safety: { classification: "sensitive", reviewed: true, rules: ["topic-death-fatality"] } })).toBe("sensitive");
  });
});

describe("brand kit and creative modes", () => {
  const kit = { surface: "#173d32", ink: "#ffffff", ink_muted: "#d6e5dd", accent: "#f1d8a7", on_accent: "#173d32" };
  it("validates a brand kit: hex colors, bounded text, https secondary; anything wrong is null", () => {
    expect(validateAdBrand(kit)).toEqual(kit);
    expect(validateAdBrand({ ...kit, wordmark: { text: "NapSite", mark: "." }, eyebrow: "Our website partner", context: "Lazy Tensor is built on napsite.com", secondary: { label: "See plans & pricing", url: "https://napsite.com/pricing" } })?.secondary?.label).toBe("See plans & pricing");
    expect(validateAdBrand({ ...kit, surface: "#17 3d32" })).toBeNull();
    expect(validateAdBrand({ ...kit, surface: "#FFFFFF" })).toBeNull();
    expect(validateAdBrand({ ...kit, surface: "green" })).toBeNull();
    expect(validateAdBrand({ ...kit, eyebrow: "x".repeat(41) })).toBeNull();
    expect(validateAdBrand({ ...kit, context: "<b>hi</b>" })).toBeNull();
    expect(validateAdBrand({ ...kit, wordmark: { text: "" } })).toBeNull();
    // An unusable secondary is dropped on its own; the kit survives.
    expect(validateAdBrand({ ...kit, secondary: { label: "Go", url: "http://x.example/" } })).toEqual(kit);
    expect(validateAdBrand({ ...kit, secondary: { label: "Go" } })).toEqual(kit);
    expect(validateAdBrand({ ...kit, secondary: "pricing" })).toEqual(kit);
    expect(validateAdBrand({ ...kit, footer: { surface: "#edf1ed", ink: "#173d32" } })).toBeNull();
    expect(validateAdBrand({ ...kit, eyebrow: null, wordmark: null, secondary: null, footer: null })).toEqual(kit);
    expect(validateAdBrand(null)).toBeNull();
    expect(validateAdBrand([])).toBeNull();
  });
  it("mixes hex colors and derives the light footer palette", () => {
    expect(mixHex("#000000", "#ffffff", 0.5)).toBe("#808080");
    expect(mixHex("#173d32", "#edf1ed", 0)).toBe("#173d32");
    expect(mixHex("#173d32", "#edf1ed", 1)).toBe("#edf1ed");
    expect(footerPalette(kit)).toEqual({ surface: "#edf1ed", ink: "#173d32", ink_muted: mixHex("#173d32", "#edf1ed", 0.35) });
    expect(footerPalette({ ...kit, footer: { surface: "#fafafa", ink: "#111111", ink_muted: "#555555" } })).toEqual({ surface: "#fafafa", ink: "#111111", ink_muted: "#555555" });
  });
  const img = (width: number, height: number) => ({ url: "https://cdn.example.com/a.jpg", width, height });
  const base = {
    delivery_id: "0192f8a0-1234-7abc-8def-0123456789ab", flight_id: "0192f8a0-1234-7abc-8def-0123456789ac", creative_id: "0192f8a0-1234-7abc-8def-0123456789ad",
    revision: 1, format: "band", href: "/go/0192f8a0-1234-7abc-8def-0123456789ab", label: "advertisement", about: { advertiser: "A" },
    content: { advertiser: "A", headline: "H", description: "D", cta: "Go", logo: null, image: null },
  };
  it("preserves only short house column streams with a poster and a first-party URL", () => {
    const video = { url: `https://api.scalemule.com/v1/videos/${base.creative_id}/playlist.m3u8`, width: 1080, height: 1920, seconds: 11 };
    const content = { ...base.content, image_wide: img(800, 600), mode: "photo", video };
    const unit = { ...base, format: "column", about: { ...base.about, kind: "house" }, content };
    expect(validateAdDelivery(unit)?.content.video).toEqual(video);
    for (const other of [
      { ...unit, format: "band" }, { ...unit, about: { ...base.about, kind: "direct" } },
      { ...unit, content: { ...content, image_wide: null } },
      ...[{ url: video.url.replace("api.", "other.") }, { seconds: 31 }, { width: 0 }].map(change =>
        ({ ...unit, content: { ...content, video: { ...video, ...change } } })),
    ]) {
      const ad = validateAdDelivery(other);
      expect(ad).not.toBeNull();
      expect(ad?.content.video).toBeUndefined();
    }
  });
  it("keeps a delivery whose brand kit is malformed, in the default palette", () => {
    expect(validateAdDelivery({ ...base, brand: { surface: "green" } })?.brand).toBeUndefined();
    expect(validateAdDelivery({ ...base, brand: null })?.brand).toBeUndefined();
    expect(validateAdDelivery({ ...base, brand: kit })?.brand).toEqual(kit);
  });
  it("parses creative modes, photo images, focal point and box-exact artwork", () => {
    const d = validateAdDelivery({ ...base, content: { ...base.content, mode: "photo", image_wide: img(1200, 420), image_tall: img(300, 400), focal: { x: 0.3, y: 0.6 } } });
    expect(d?.content.mode).toBe("photo");
    expect(d?.content.image_wide?.width).toBe(1200);
    expect(d?.content.image_tall?.height).toBe(400);
    expect(d?.content.focal).toEqual({ x: 0.3, y: 0.6 });
    expect(validateAdDelivery({ ...base, content: { ...base.content, mode: "collage" } })).toBeNull();
    expect(validateAdDelivery({ ...base, content: { ...base.content, focal: { x: 2, y: 0 } } })).toBeNull();
    expect(validateAdDelivery({ ...base, content: { ...base.content, image_wide: img(0, 10) } })).toBeNull();
    const art = validateAdDelivery({
      ...base,
      content: {
        ...base.content, mode: "artwork", artwork_cta: true,
        artwork: { band: img(1200, 280), band_mobile: img(360, 361), column: img(300, 520), inline_card_mobile: img(720, 480), partner_footer: img(1199, 240) },
      },
    });
    expect(art?.content.mode).toBe("artwork");
    expect(art?.content.artwork_cta).toBe(true);
    expect(Object.keys(art?.content.artwork ?? {}).sort()).toEqual(["band", "column", "inline_card_mobile"]);
    expect(artworkFits("inline_card_mobile", img(900, 600))).toBe(true);
    expect(artworkFits("inline_card_mobile", img(900, 650))).toBe(false);
    expect(artworkFits("band", img(1200, 280))).toBe(true);
    expect(artworkFits("band", img(1200, 281))).toBe(false);
    const none = validateAdDelivery({ ...base, content: { ...base.content, mode: "artwork", artwork: { band: img(10, 10) } } });
    expect(none?.content.artwork).toBeUndefined();
  });
});

describe("adReaderDevice", () => {
  it("names the device class and nothing finer", async () => {
    const { adReaderDevice } = await import("./ads");
    const cases: [string | null | undefined, string][] = [
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 Version/27.2 Mobile/15E148 Safari/604.1", "iphone"],
      ["Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 CriOS/158.0 Mobile/15E148 Safari/604.1", "iphone"],
      ["Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Mobile/15E148 Safari/604.1", "ipad"],
      ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/27.0 Safari/605.1.15", "mac"],
      ["Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 Chrome/143.0.0.0 Mobile Safari/537.36", "android"],
      ["Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36", "windows"],
      ["Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/143.0.0.0 Safari/537.36", "other"],
      ["", "other"], [null, "other"], [undefined, "other"],
    ];
    for (const [ua, device] of cases) expect(adReaderDevice(ua), String(ua)).toBe(device);
  });
});

describe("photo ads", () => {
  it("never put copy on a dimmed photograph", async () => {
    const css = (await import("node:fs")).readFileSync(new URL("../ads.css", import.meta.url), "utf8");
    const photo = css.split("}").filter((rule) => rule.includes(".sm-ad--photo"));
    expect(photo.length).toBeGreaterThan(5);
    expect(photo.join("}")).not.toMatch(/scrim|gradient/);
  });
});
