import React from "react";
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import {
  adoptionAvailability,
  petCredit,
  petHeadline,
  petPhotoSources,
  petPlace,
  petProfileMetadata,
  petReferences,
  preparePawWalk,
  resolvePetCommunity,
  safePetLink,
  shelterPhone,
  type PetResource,
} from "./pets";
import { PetsSection, SponsorAcknowledgment } from "./pets-view";
import { openPawFlow, sealPawFlow } from "./pets-auth-server";
const id = "019a1234-1234-7123-8123-123456789abc";
describe("pet publication boundaries", () => {
  it("constrains community choices to actual coverage and preserves regional defaults", () => {
    const areas = [{ id, slug: "us-ca-dublin", name: "Dublin" }];
    expect(resolvePetCommunity(areas, "uncovered", "us-ca-dublin")?.id).toBe(
      id,
    );
    expect(resolvePetCommunity(areas, "uncovered")).toBeUndefined();
    expect(resolvePetCommunity(areas)).toBeUndefined();
  });
  it("only accepts stable references, without copying private metadata", () => {
    expect(
      petReferences({
        pet_resources: [
          {
            collection_slug: "pets",
            id,
            kind: "profile",
            owner_email: "private@example.test",
          },
          { collection_slug: "../private", id, kind: "profile" },
        ],
      }),
    ).toEqual([{ collection_slug: "pets", id, kind: "profile" }]);
    expect(
      petReferences({
        pet_resources: [
          {
            collection_slug: "pets",
            id: "00000000-0000-0000-0000-000000000000",
            kind: "profile",
          },
        ],
      }),
    ).toEqual([]);
  });
  it("does not imply current adoption availability from a stale or future source", () => {
    const now = Date.parse("2026-10-14T12:00:00Z"),
      source = {
        organization: "Test shelter",
        official_url: "https://shelter.example.test",
        availability_confirmed: true,
        verified_at: "2026-10-14T11:00:00Z",
      };
    expect(adoptionAvailability(source, now)).toBe("confirmed");
    expect(
      adoptionAvailability(
        { ...source, verified_at: "2026-10-12T11:00:00Z" },
        now,
      ),
    ).toBe("check_with_organization");
    expect(
      adoptionAvailability(
        { ...source, verified_at: "2026-10-15T11:00:00Z" },
        now,
      ),
    ).toBe("check_with_organization");
    expect(adoptionAvailability(null, now)).toBe("check_with_organization");
  });
  it("does not emit private/unavailable profile OG data", () => {
    expect(
      petProfileMetadata(null, "https://example.test/pets/secret"),
    ).toEqual({
      title: "Pet profile unavailable",
      robots: { index: false, follow: false },
    });
  });
  it("rejects executable, credential-bearing and protocol-relative links", () => {
    for (const url of [
      "javascript:alert(1)",
      "//evil.example",
      "/\\evil.example",
      "https://user:pass@example.test",
      "data:text/html,test",
    ])
      expect(safePetLink(url)).toBeUndefined();
    expect(safePetLink("/pets/" + id)).toBe("/pets/" + id);
  });
  it("bounds existing Meet dog-walk extensions", () => {
    const input = {
      duration_minutes: 30,
      distance_km: 1.5,
      leash: "required" as const,
      size_guidance: "Any size",
      accessibility: "Check the public venue",
    };
    expect(preparePawWalk(input)).toEqual(input);
    expect(() => preparePawWalk({ ...input, distance_km: NaN })).toThrow();
    expect(() => preparePawWalk({ ...input, duration_minutes: 0 })).toThrow();
  });
  it("renders an honest empty state without fabricated pets, photos or sponsorships", () => {
    const html = renderToStaticMarkup(
      <PetsSection communities={[]} resources={[]} mediaUrl={() => ""} />,
    );
    expect(html).toContain("Bay Area Paw");
    expect(html).toContain("No current, reviewed notices");
    expect(html).not.toContain("Joybound");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("iframe");
  });
  it("renders the collection-managed cover and refuses unsafe cover URLs", () => {
    const base = { communities: [], resources: [], mediaUrl: () => "" };
    const fallback = renderToStaticMarkup(<PetsSection {...base} />);
    expect(fallback).toContain("Boyko Mihaylov");
    expect(fallback).toContain("cdn-public.scalemule.com");

    const managed = renderToStaticMarkup(
      <PetsSection
        {...base}
        coverPhoto={{
          url: "https://cdn-public.scalemule.com/app/anonymous/photos/p/w800.webp",
          alt: "A seasonal cover — Джаспър 🐾",
          credit: "Community photographer",
          credit_url: "https://example.com/photographer",
        }}
      />,
    );
    expect(managed).toContain("w800.webp");
    expect(managed).toContain("Community photographer");
    expect(managed).toContain("https://example.com/photographer");
    expect(managed).not.toContain("Boyko Mihaylov");

    for (const url of [
      "http://insecure.example/x.webp",
      'https://x/" onload="alert(1)',
      "javascript:alert(1)",
    ]) {
      const html = renderToStaticMarkup(
        <PetsSection
          {...base}
          coverPhoto={{ url, alt: "a", credit: "c", credit_url: url }}
        />,
      );
      expect(html).toContain("Boyko Mihaylov");
      expect(html).not.toContain("alert(1)");
    }
  });
  it("never treats an upstream outage as an empty lost-pet board", () => {
    const html = renderToStaticMarkup(
      <PetsSection
        communities={[]}
        resources={[]}
        mediaUrl={() => ""}
        unavailable
      />,
    );
    expect(html).toContain("can’t load");
    expect(html).not.toContain("No current, reviewed notices");
    expect(html).not.toContain("ready for its first neighbors");
  });
  it("removes expired paid sponsorship acknowledgments", () => {
    const html = renderToStaticMarkup(
      <SponsorAcknowledgment
        now={2000}
        acknowledgment={{
          campaign_id: id,
          placement_id: id,
          publication_id: id,
          sponsor_id: id,
          placement_type: "community_partner",
          creative: { name: "Test sponsor", description: "" },
          starts_at: new Date(0).toISOString(),
          ends_at: new Date(1000).toISOString(),
        }}
      />,
    );
    expect(html).toBe("");
  });
});
describe("shelter record cards", () => {
  const record = (over: Partial<PetResource>): PetResource => ({
    id,
    kind: "found",
    area_id: id,
    revision: 1,
    content: {
      name: "Found cat",
      species: "Cat",
      story:
        "Male Domestic Shorthair. Came in Nov 26. Held at Contra Costa County Animal Services (Martinez). Shelters hold strays for only a few days.",
      breed: "Domestic Shorthair",
      personality: "Detroit Ave, Concord Ca · ID #A1056526",
      activities: [],
      category: "",
      attribution: "Contra Costa County Animal Services (Martinez)",
    },
    media: [],
    origin: "shelter_record",
    locality: "Martinez",
    listing: {
      custody: "shelter_hold",
      named: false,
      shelter: "Contra Costa County Animal Services (Martinez)",
      shelter_phone: "+19256088400",
    },
    ...over,
  });
  const section = (resources: PetResource[]) =>
    renderToStaticMarkup(
      <PetsSection
        communities={[{ id, slug: "us-ca-pleasant-hill", name: "Pleasant Hill" }]}
        resources={resources}
        mediaUrl={(resource, media) => `/api/pets/${resource}/media/${media}`}
        regionLabel="Diablo Valley"
      />,
    );
  const cdn =
    "https://cdn-public.scalemule.com/01a1382e-6aff-7091-a757-12433a04eed1/anonymous/photos/01a26018-56d4-70ea-8749-f4cb926289ce";
  const copy = (width: number, format: string) => ({
    url: `${cdn}/w${width}_h0_scaledown_q82_${format}.${format === "jpeg" ? "jpg" : format}`,
    width,
    height: Math.round((width * 3) / 4),
    format,
  });
  const photo = (over: Partial<PetResource["media"][number]> = {}) => ({
    id: "01a26018-56d4-70ea-8749-f4cb926289ce",
    caption: "Мурка 🐈 — Tabby",
    attribution: "",
    status: "PUBLISHED",
    ...over,
  });
  it("loads a pet's picture from the copies ScaleMule Photos made, straight from the CDN", () => {
    const html = section([
      record({
        media: [
          photo({
            url: copy(480, "jpeg").url,
            thumb_url: copy(160, "jpeg").url,
            renditions: {
              gallery: [
                copy(480, "webp"),
                copy(160, "jpeg"),
                copy(480, "jpeg"),
                copy(160, "webp"),
              ],
              thumbnail: [],
            },
          }),
        ],
      }),
    ]);
    // Every size Photos made, narrowest first, in both types; the widest JPEG is the plain src.
    expect(html).toContain(
      `srcSet="${cdn}/w160_h0_scaledown_q82_webp.webp 160w, ${cdn}/w480_h0_scaledown_q82_webp.webp 480w"`,
    );
    expect(html).toContain(
      `srcSet="${cdn}/w160_h0_scaledown_q82_jpeg.jpg 160w, ${cdn}/w480_h0_scaledown_q82_jpeg.jpg 480w"`,
    );
    expect(html).toContain(`src="${cdn}/w480_h0_scaledown_q82_jpeg.jpg"`);
    expect(html).toContain('width="480" height="360"');
    expect(html).toContain('alt="Мурка 🐈 — Tabby"');
    // The site's own photo route is not asked for a picture that has CDN copies.
    expect(html).not.toContain("/api/pets/");
  });
  it("shows an older record, whose copies are still being made, through the site's photo route", () => {
    const html = section([record({ media: [photo()] })]);
    expect(html).toContain(
      `/api/pets/${id}/media/01a26018-56d4-70ea-8749-f4cb926289ce?width=640&amp;format=webp`,
    );
    expect(html).not.toContain("/anonymous/photos/01a26018-56d4-70ea-8749-f4cb926289ce");
  });
  it("uses only addresses that are ScaleMule Photos copies", () => {
    const sources = (gallery: unknown[]) =>
      petPhotoSources(photo({ renditions: { gallery: gallery as never } }));
    expect(sources([copy(320, "webp")])).toEqual({
      src: `${cdn}/w320_h0_scaledown_q82_webp.webp`,
      width: 320,
      height: 240,
      webp: `${cdn}/w320_h0_scaledown_q82_webp.webp 320w`,
      jpeg: undefined,
    });
    for (const bad of [
      // The original upload: never a picture to show.
      { ...copy(320, "jpeg"), url: "https://cdn-public.scalemule.com/app/anonymous/01a26018-56d4-70ea-8749-f4cb926289ce" },
      { ...copy(320, "jpeg"), url: "https://evil.example/app/anonymous/photos/p/w320.jpg" },
      { ...copy(320, "jpeg"), url: "http://cdn-public.scalemule.com/app/anonymous/photos/p/w320.jpg" },
      { ...copy(320, "jpeg"), url: `${cdn}/w320.jpg?x=1` },
      { ...copy(320, "jpeg"), url: `${cdn}/w320.jpg 9999w, https://evil.example/x.jpg` },
      { ...copy(320, "jpeg"), url: "javascript:alert(1)" },
      { ...copy(320, "jpeg"), width: 0 },
      { ...copy(320, "jpeg"), width: "320" },
      { url: `${cdn}/w320.jpg` },
      null,
      "котик-🐈",
    ])
      expect(sources([bad]), JSON.stringify(bad)).toBeUndefined();
    expect(petPhotoSources(photo())).toBeUndefined();
    expect(petPhotoSources(photo({ renditions: null }))).toBeUndefined();
    expect(petPhotoSources(undefined)).toBeUndefined();
    // One bad entry does not hide the good ones.
    expect(
      sources([{ ...copy(320, "jpeg"), url: "javascript:alert(1)" }, copy(480, "jpeg")])?.src,
    ).toBe(`${cdn}/w480_h0_scaledown_q82_jpeg.jpg`);
  });
  it("prints the record's own town, not the paper's area", () => {
    const html = section([record({})]);
    expect(html).toContain("Found pet · Martinez");
    expect(html).not.toContain("Found pet · Pleasant Hill");
    // A neighbor's own post has no town of its own: it keeps the community.
    const own = section([
      record({ origin: undefined, locality: undefined, listing: undefined }),
    ]);
    expect(own).toContain("Found pet · Pleasant Hill");
  });
  it("credits a shelter, a person's notice and a neighbor differently", () => {
    expect(petCredit(record({}))).toBe(
      "From Contra Costa County Animal Services (Martinez)",
    );
    const owners = record({
      kind: "lost",
      listing: { custody: "owner_report", named: true },
      content: {
        ...record({}).content,
        name: "Мила 🐾",
        attribution: "the owner, on 24PetConnect",
      },
    });
    expect(petCredit(owners)).toBe("Posted by the owner, on 24PetConnect");
    expect(petHeadline(owners)).toBe("Lost: Мила 🐾.");
    expect(petHeadline(record({}))).toBe("Found cat.");
    expect(
      petCredit(record({ origin: undefined, listing: undefined })),
    ).toBe("Shared by Contra Costa County Animal Services (Martinez)");
    // An organizer's own calendar is not a neighbor's post.
    const organizers = (attribution: string) =>
      record({
        kind: "event",
        origin: "organizer",
        listing: undefined,
        content: { ...record({}).content, attribution },
      });
    expect(petCredit(organizers("East Bay SPCA"))).toBe(
      "From East Bay SPCA’s calendar",
    );
    expect(petCredit(organizers("Joybound People & Pets"))).toBe(
      "From Joybound People & Pets’ calendar",
    );
    expect(petCredit(organizers("Приют «Лапа» 🐾"))).toBe(
      "From Приют «Лапа» 🐾’s calendar",
    );
    expect(petPlace(record({ locality: "  " }), "Pleasant Hill")).toBe(
      "Pleasant Hill",
    );
    expect(petPlace(record({ locality: "小樽" }), "Pleasant Hill")).toBe("小樽");
    const html = section([record({})]);
    expect(html).toContain("Detroit Ave, Concord Ca · ID #A1056526");
    expect(html).not.toContain("Shared by");
  });
  it("says the safety note once for a list of notices", () => {
    const html = section([
      record({}),
      record({ id: "019a1234-1234-7123-8123-123456789abd" }),
      record({ id: "019a1234-1234-7123-8123-123456789abe" }),
    ]);
    expect(html.split("Never send money").length - 1).toBe(1);
  });
  it("gives a shelter's own line only when it is a plain US number", () => {
    expect(shelterPhone(record({}))).toEqual({
      href: "tel:+19256088400",
      text: "(925) 608-8400",
    });
    expect(
      shelterPhone(record({ listing: { shelter_phone: "925-608-8400 x5" } })),
    ).toBeNull();
    expect(shelterPhone(record({ listing: null }))).toBeNull();
  });
});
describe("network sign-in CSRF binding", () => {
  it("binds state, app secret, expiry and same-site return path", () => {
    const flow = sealPawFlow(
      "state",
      "//evil.example",
      "isolated-test-key",
      1000,
    );
    expect(openPawFlow(flow, "state", "isolated-test-key", 1001)).toBe(
      "/account",
    );
    expect(openPawFlow(flow, "wrong", "isolated-test-key", 1001)).toBeNull();
    expect(openPawFlow(flow, "state", "other-app-key", 1001)).toBeNull();
    expect(openPawFlow(flow, "state", "isolated-test-key", 601001)).toBeNull();
    expect(
      openPawFlow(flow + ".extra", "state", "isolated-test-key", 1001),
    ).toBeNull();
  });
});
