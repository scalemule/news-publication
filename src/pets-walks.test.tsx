// @vitest-environment jsdom
import React from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  isNeighborWalk,
  petHeadline,
  walkName,
  walkPlaceProblem,
  walkWordsProblem,
  WALK_PLACE_MAX,
  type OwnPetResource,
  type PetResource,
} from "./pets";
import { PetWalkForm } from "./pets-forms";
import { PetEventCard } from "./pets-view";
import { PetBrowsePage, PetStoryPage, PetSubmitPage } from "./pets-plugin";
import { createPublicationPetsHandler, type PetScope } from "./pets-server";

const area = "019a1234-1234-7123-8123-123456789abc";
const id = "019a1234-1234-7123-8123-123456789abd";
const communities = [{ id: area, slug: "us-ca-dublin", name: "Dublin" }];
const policy = {
  version: "test",
  text: "Publication permission",
  guidelines: "Community guidelines",
};
const scope: PetScope = {
  apiKey: "isolated-test-key",
  gatewayUrl: "https://platform.example.test",
  origin: "https://paper.example.test",
  collectionSlug: "pet-community",
  accessToken: "isolated-test-session",
  writesEnabled: true,
  clientContext: {},
};
function walk(over: Partial<PetResource["content"]> = {}): PetResource {
  const starts = new Date(Date.now() + 26 * 3600000);
  return {
    id,
    kind: "event",
    area_id: area,
    revision: 3,
    media: [],
    content: {
      name: "Dog walk at Парк 🐾 main gate",
      species: "Dog",
      story: "An easy loop.",
      breed: "",
      personality: "",
      activities: [],
      category: "",
      attribution: "",
      source: null,
      meeting_place: "Парк 🐾 main gate",
      event: {
        starts_at: starts.toISOString(),
        ends_at: new Date(starts.getTime() + 45 * 60000).toISOString(),
        event_type: "walk",
        cost: "unknown",
        cost_verified: false,
      },
      ...over,
    },
  } as PetResource;
}
function later(hours: number) {
  const date = new Date(Date.now() + hours * 3600000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("a neighbor's walk", () => {
  it("is an event of type walk with a place and no organization", () => {
    expect(isNeighborWalk(walk())).toBe(true);
    expect(isNeighborWalk(walk({ meeting_place: "  " }))).toBe(false);
    expect(isNeighborWalk(walk({ meeting_place: null }))).toBe(false);
    expect(
      isNeighborWalk(
        walk({
          source: {
            organization: "A shelter",
            official_url: "https://example.test/walk",
            availability_confirmed: false,
          },
        }),
      ),
    ).toBe(false);
    const clinic = walk();
    clinic.content.event!.event_type = "vaccination";
    expect(isNeighborWalk(clinic)).toBe(false);
    expect(isNeighborWalk({ ...walk(), kind: "profile" })).toBe(false);
  });
  it("names a public place, never an address or a way to reach someone", () => {
    for (const place of [
      "Mitchell Park, by the dog run",
      "Pier 39 entrance",
      "St. Mary's Park, north gate",
      "Lake Merritt, 12th Street entrance",
      "Парк Золотые Ворота, главный вход",
      "金门公园 东门",
      "Crissy Field 🐾 east lot",
      "п".repeat(WALK_PLACE_MAX),
    ])
      expect(walkPlaceProblem(place), place).toBe("");
    for (const place of [
      "",
      "   ",
      "1250 Main Street",
      "12 Oak St",
      "5 Elm Street, blue house",
      "99 Main Street Apt 4B",
      "１２５０ Main Street",
      "call 4155550123",
      "41 55 55 01 23",
      "4-1-5-5-5-5-0-1-2-3",
      "call 41\u200b55\u200b55\u200b01\u200b23",
      "Park\u202egate",
      "\u200b",
      "🐾🐾",
      "١٢٣٤ شارع",
      "me@example.com",
      "me＠example.com",
      "https://example.com/meet",
      "ｈｔｔｐｓ：／／ｅｘａｍｐｌｅ．ｃｏｍ",
      "www.example.com",
      "example.com/meet",
      "telegram t.me/joe",
      "IG: dogwalker.sf",
      "meet.example.com",
      "Unit #4 lobby",
      "Unit ＃4 lobby",
      "п".repeat(WALK_PLACE_MAX + 1),
    ])
      expect(walkPlaceProblem(place), place).not.toBe("");
  });
  it("is described without a way to reach its host", () => {
    for (const story of [
      "An easy loop on leash. Friendly dogs welcome.",
      "Dogs under 30 lbs, 2.5 miles, 9:30-10:30, about 45 minutes.",
      "Лёгкая прогулка 🐕 小型犬歓迎",
      "Meet by the S.F. Zoo sign. We walk rain or shine!",
    ])
      expect(walkWordsProblem(story), story).toBe("");
    for (const story of [
      "Text me at 415 555 0123",
      "Text (415) 555-0123 to join",
      "Call ４１５.５５５.０１２３",
      "Write me@example.com",
      "Details at example.com/walk",
      "Find me on Instagram",
      "DM joe_walks for the route",
      "Join here: https://example.com",
      "Park\u202egate",
    ])
      expect(walkWordsProblem(story), story).toContain("Leave out phone numbers");
  });
  it("is called after its place, within the store's name limit and on whole characters", () => {
    expect(walkName("  Mitchell   Park ")).toBe("Dog walk at Mitchell Park");
    const long = walkName("🐾".repeat(WALK_PLACE_MAX));
    expect(Array.from(long).length).toBe(100);
    expect(long.endsWith("🐾")).toBe(true);
    expect(petHeadline(walk())).toBe("Dog walk at Парк 🐾 main gate");
  });
  it("shows where and when on its card, and no organization", () => {
    const html = renderToStaticMarkup(
      <PetEventCard
        resource={walk()}
        community="Dublin"
        href={"/pets/" + id}
        mediaUrl={() => ""}
      />,
    );
    expect(html).toContain("Neighborhood dog walk");
    expect(html).toContain("Meet at Парк 🐾 main gate.");
    expect(html).toContain("Organized by a neighbor, free to join.");
    expect(html).not.toContain("official organization");
    expect(html).not.toContain("Official details");
  });
  it("shows its time, place, length and the safety note on its own page", () => {
    const html = renderToStaticMarkup(
      <PetStoryPage
        resource={walk()}
        communities={communities}
        signedIn={false}
        canonicalOrigin="https://paw.example.test"
      />,
    );
    expect(html).toContain("<h1>Dog walk at Парк 🐾 main gate</h1>");
    expect(html).toContain("Meet at Парк 🐾 main gate. About 45 minutes.");
    expect(html).toContain("Walks are independently organized");
    expect(html).toContain('href="/pets/browse/walks"');
  });
});

describe("the walk form", () => {
  function mount(initial?: OwnPetResource) {
    return render(
      <PetWalkForm
        communities={communities}
        policy={policy}
        initial={initial}
        walksUrl="/pets/browse/walks"
      />,
    );
  }
  it("says what is missing beside each field, focuses the first, and sends nothing", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    const { container } = mount();
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    expect(container.querySelector("form")?.noValidate).toBe(true);
    expect(document.activeElement).toBe(screen.getByLabelText(/Town/));
    expect(screen.getByText("Choose the town.")).toBeTruthy();
    expect(screen.getByText("Say where the walk meets.")).toBeTruthy();
    expect(screen.getByText("Choose the day and time.")).toBeTruthy();
    expect(screen.getByText("Tell neighbors what to expect.")).toBeTruthy();
    expect(
      screen.getByText("Accept the publication permission to continue."),
    ).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("refuses an address, a past time and a time too far ahead, and keeps what was typed", () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    mount();
    const place = screen.getByLabelText(/Where to meet/) as HTMLInputElement;
    fireEvent.change(place, { target: { value: "1250 Main Street" } });
    const when = screen.getByLabelText(/Day and time/) as HTMLInputElement;
    fireEvent.change(when, { target: { value: later(-2) } });
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    expect(screen.getByText(/Leave out street numbers/)).toBeTruthy();
    expect(screen.getByText("Choose a time that has not passed.")).toBeTruthy();
    expect(place.value).toBe("1250 Main Street");
    fireEvent.change(when, { target: { value: later(24 * 70) } });
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    expect(screen.getByText("List a walk up to 60 days ahead.")).toBeTruthy();
    expect(fetch).not.toHaveBeenCalled();
  });
  it("sends one walk for review, with the same key when the same words are sent again", async () => {
    const bodies: Record<string, unknown>[] = [];
    let fail = true;
    const fetch = vi.fn(async (_url: string, init: RequestInit) => {
      bodies.push(JSON.parse(String(init.body)));
      if (fail) {
        fail = false;
        return Response.json({ error: "Please wait before trying again." }, { status: 429 });
      }
      return Response.json({ data: { id, revision: 1, status: "submitted" } });
    });
    vi.stubGlobal("fetch", fetch);
    mount();
    fireEvent.change(screen.getByLabelText(/Town/), { target: { value: area } });
    fireEvent.change(screen.getByLabelText(/Where to meet/), {
      target: { value: "  Парк 🐾   main gate " },
    });
    fireEvent.change(screen.getByLabelText(/Day and time/), {
      target: { value: later(26) },
    });
    fireEvent.change(screen.getByLabelText(/How long/), { target: { value: "45" } });
    fireEvent.change(screen.getByLabelText(/What to expect/), {
      target: { value: "An easy loop." },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    await waitFor(() =>
      expect(screen.getByText("Please wait before trying again.")).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    await waitFor(() =>
      expect(screen.getByText("Your walk is with our editors.")).toBeTruthy(),
    );
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toBe("/api/pets");
    expect(fetch.mock.calls[0][1].method).toBe("POST");
    const sent = bodies[1] as {
      kind: string;
      area_id: string;
      submit: boolean;
      visibility: string;
      idempotency_key: string;
      consent: { version: string; accepted: boolean };
      content: {
        name: string;
        meeting_place: string;
        source?: unknown;
        event: { starts_at: string; ends_at: string; event_type: string; cost: string };
      };
    };
    expect(sent.kind).toBe("event");
    expect(sent.area_id).toBe(area);
    expect(sent.submit).toBe(true);
    expect(sent.visibility).toBe("public");
    expect(sent.consent).toEqual({ version: "test", accepted: true });
    expect(sent.content.meeting_place).toBe("Парк 🐾 main gate");
    expect(sent.content.name).toBe("Dog walk at Парк 🐾 main gate");
    expect(sent.content.source).toBeUndefined();
    expect(sent.content.event.event_type).toBe("walk");
    expect(sent.content.event.cost).toBe("unknown");
    expect(
      Date.parse(sent.content.event.ends_at) - Date.parse(sent.content.event.starts_at),
    ).toBe(45 * 60000);
    expect(sent.idempotency_key).toBe(bodies[0].idempotency_key);
    expect(screen.getByRole("link", { name: "See walks" }).getAttribute("href")).toBe(
      "/pets/browse/walks",
    );
  });
  it("follows the community's own limits on length and notice", () => {
    vi.stubGlobal("fetch", vi.fn());
    render(
      <PetWalkForm
        communities={communities}
        policy={policy}
        rules={{ longest_hours: 1, days_ahead: 7 }}
      />,
    );
    const lengths = Array.from(
      (screen.getByLabelText(/How long/) as HTMLSelectElement).options,
    ).map((option) => option.value);
    expect(lengths).toEqual(["30", "45", "60"]);
    fireEvent.change(screen.getByLabelText(/What to expect/), {
      target: { value: "Text me at 415 555 0123" },
    });
    fireEvent.change(screen.getByLabelText(/Day and time/), {
      target: { value: later(24 * 9) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    expect(screen.getByText("List a walk up to 7 days ahead.")).toBeTruthy();
    expect(screen.getByText(/Neighbors join by coming to the place/)).toBeTruthy();
  });
  it("changes a listed walk in place with its current revision", async () => {
    const calls: { url: string; method?: string; body: Record<string, unknown> }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, method: init.method, body: JSON.parse(String(init.body)) });
        return Response.json({ data: { id, revision: 4, status: "submitted" } });
      }),
    );
    mount({
      ...(walk() as OwnPetResource),
      visibility: "public",
      status: "published",
      review_note: "",
    });
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Change your walk.");
    expect((screen.getByLabelText(/Where to meet/) as HTMLInputElement).value).toBe(
      "Парк 🐾 main gate",
    );
    expect((screen.getByLabelText(/How long/) as HTMLSelectElement).value).toBe("45");
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByRole("button", { name: "Send for review" }));
    await waitFor(() =>
      expect(screen.getByText("Your walk is with our editors.")).toBeTruthy(),
    );
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe("/api/pets/" + id);
    expect(calls[0].method).toBe("PUT");
    expect(calls[0].body.expected_revision).toBe(3);
    expect(calls[0].body.idempotency_key).toBeUndefined();
  });
});

describe("walk pages", () => {
  const collection = {
    areas: communities,
    submission_policy: policy,
    config: { neighbor_walks: {} },
  };
  const closed = { areas: communities, submission_policy: policy, config: {} };
  it("lists walks that have not started, soonest first, with a way to list one", async () => {
    const sooner = walk();
    const later = walk({ name: "Dog walk at the pier" });
    later.id = "019a1234-1234-7123-8123-123456789abe";
    later.content.event!.starts_at = new Date(Date.now() + 80 * 3600000).toISOString();
    const asked: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        asked.push(url);
        return Response.json({
          data: url.includes("/pets?")
            ? { items: [later, sooner], next_cursor: null }
            : collection,
        });
      }),
    );
    const html = renderToStaticMarkup(
      await PetBrowsePage({ scope, kind: "walks", query: { community: "us-ca-dublin" } }),
    );
    const list = new URL(asked.find((url) => url.includes("/pets?"))!);
    expect(list.searchParams.get("kind")).toBe("event");
    expect(list.searchParams.get("event_type")).toBe("walk");
    expect(list.searchParams.get("area_id")).toBe(area);
    expect(Date.parse(list.searchParams.get("starts_after")!)).toBeLessThanOrEqual(Date.now());
    expect(html).toContain("Fresh air. Familiar faces.");
    expect(html.indexOf("Парк 🐾 main gate")).toBeLessThan(html.indexOf("the pier"));
    expect(html).toContain('href="/pets/submit?kind=walk&amp;community=us-ca-dublin"');
    expect(html).toContain("Walks are independently organized");
    expect(html).not.toContain("Species");
  });
  it("says so when no walk is listed", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json({
          data: url.includes("/pets?") ? { items: [], next_cursor: null } : collection,
        }),
      ),
    );
    const html = renderToStaticMarkup(
      await PetBrowsePage({ scope, kind: "walks", query: {} }),
    );
    expect(html).toContain("No walks are listed yet. Yours could be the first.");
    expect(html).toContain('href="/pets/submit?kind=walk"');
  });
  it("offers no walk form where the community has not opened walks to neighbors", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json({
          data: url.includes("/pets?")
            ? { items: [walk()], next_cursor: null }
            : url.includes("/pets/mine")
              ? { items: [], next_cursor: null }
              : closed,
        }),
      ),
    );
    const list = renderToStaticMarkup(
      await PetBrowsePage({ scope, kind: "walks", query: {} }),
    );
    expect(list).toContain("Meet at Парк 🐾 main gate.");
    expect(list).not.toContain("List a walk");
    const form = renderToStaticMarkup(
      await PetSubmitPage({ scope, signedIn: true, kind: "walk" }),
    );
    expect(form).toContain("Walks are not open here yet.");
    expect(form).not.toContain("Where to meet");
    const general = renderToStaticMarkup(
      await PetSubmitPage({ scope, signedIn: true }),
    );
    expect(general).toContain("Pet name");
    expect(general).not.toContain("List a walk");
  });
  it("opens the walk form for kind=walk, and keeps the sign-in return on it", async () => {
    const signedOut = renderToStaticMarkup(
      await PetSubmitPage({ scope, signedIn: false, kind: "walk", community: "us-ca-dublin" }),
    );
    expect(signedOut).toContain("List a dog walk.");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        Response.json({
          data: url.includes("/pets/mine") ? { items: [], next_cursor: null } : collection,
        }),
      ),
    );
    const html = renderToStaticMarkup(
      await PetSubmitPage({ scope, signedIn: true, kind: "walk", community: "us-ca-dublin" }),
    );
    expect(html).toContain("List a dog walk.");
    expect(html).toContain("Where to meet");
    expect(html).not.toContain("Pet name");
    const general = renderToStaticMarkup(
      await PetSubmitPage({ scope, signedIn: true, community: "us-ca-dublin" }),
    );
    expect(general).toContain("Pet name");
    expect(general).toContain('href="/pets/submit?kind=walk&amp;community=us-ca-dublin"');
  });
});

describe("what the store says about a refused field", () => {
  const request = () =>
    new Request(scope.origin + "/api/pets/", {
      method: "POST",
      headers: { origin: scope.origin, "content-type": "application/json" },
      body: "{}",
    });
  it("reaches the form in the store's own words", async () => {
    const handler = createPublicationPetsHandler({
      resolve: async () => scope,
      fetch: vi.fn(async () =>
        Response.json(
          {
            success: false,
            error: {
              code: "INVALID_INPUT",
              message:
                "Invalid input for field 'community_maps': A walk lasts four hours at most",
            },
          },
          { status: 400 },
        ),
      ) as unknown as typeof fetch,
    });
    const response = await handler(request(), []);
    expect(response.status).toBe(400);
    expect((await response.json()).error).toBe("A walk lasts four hours at most");
  });
  it("stays general for anything else", async () => {
    for (const body of [
      { error: { code: "INVALID_INPUT", message: "Invalid input for field 'secret_column': database detail" } },
      { error: { code: "INTERNAL_ERROR", message: "Invalid input for field 'community_maps': database detail" } },
      { error: { code: "INVALID_INPUT", message: "Invalid input for field 'community_maps': " + "x".repeat(201) } },
      "not json",
    ]) {
      const handler = createPublicationPetsHandler({
        resolve: async () => scope,
        fetch: vi.fn(
          async () =>
            new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 400 }),
        ) as unknown as typeof fetch,
      });
      const response = await handler(request(), []);
      expect(response.status).toBe(400);
      expect((await response.json()).error).toBe(
        "We couldn’t complete that request. Please try again.",
      );
    }
  });
});
