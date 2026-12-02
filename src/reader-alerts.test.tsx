// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { ReaderAlerts, ReaderAlertsMark } from "./reader-alerts";
import { ALERTS_STORAGE_KEY, alertsAccountUrl, alertsUrl, declined, mayInvite, parseReaderAlertsState, readEnough, rememberStory } from "./reader-alerts-state";

const allowed = vi.hoisted(() => ({ functional: true }));
vi.mock("@scalemule/compliance", async (original) => ({ ...(await original<object>()), isCategoryAllowed: () => allowed.functional }));

const DAY = 24 * 60 * 60 * 1000;
const section = { id: "city-hall", name: "City Hall" };
const stored = () => parseReaderAlertsState(window.localStorage.getItem(ALERTS_STORAGE_KEY));
const bell = (props = {}) => <ReaderAlerts slug="walnutcreektimes" name="Walnut Creek Times" placement="story" section={section} {...props} />;
async function open(path: string, ui = bell()) {
  cleanup();
  window.history.replaceState(null, "", path);
  await act(async () => { render(ui); });
}
// Node's own localStorage global shadows jsdom's.
function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; }, clear: () => values.clear(), key: (i) => [...values.keys()][i] ?? null,
    getItem: (k) => values.get(k) ?? null, setItem: (k, v) => void values.set(k, String(v)), removeItem: (k) => void values.delete(k),
  };
}
beforeEach(() => {
  Object.defineProperty(window, "localStorage", { configurable: true, value: memoryStorage() });
  allowed.functional = true;
});
afterEach(cleanup);

describe("what a paper remembers", () => {
  it("counts a story once, forgets after 30 days and keeps only a few", () => {
    let state = rememberStory({}, "a", "/news/1", 0);
    state = rememberStory(state, "a", "/news/1", 1);
    expect(readEnough(state, "a")).toBe(false);
    state = rememberStory(rememberStory(state, "a", "/news/2", 2), "a", "/news/3", 3);
    expect(readEnough(state, "a")).toBe(true);
    expect(readEnough(state, "b")).toBe(false);
    for (let i = 4; i < 40; i++) state = rememberStory(state, "a", `/news/${i}`, i);
    expect(Object.keys(state.read!.a)).toHaveLength(3);
    expect(Object.keys(rememberStory(state, "b", "/news/x", 31 * DAY).read!)).toEqual(["b"]);
  });
  it("pauses 60 days after the first no and stops after the second", () => {
    const once = declined({}, 0);
    expect(mayInvite({}, 0)).toBe(true);
    expect(mayInvite(once, 59 * DAY)).toBe(false);
    expect(mayInvite(once, 60 * DAY)).toBe(true);
    expect(mayInvite(declined(once, 60 * DAY), 600 * DAY)).toBe(false);
    expect(mayInvite({ on: true }, 0)).toBe(false);
  });
  it("survives damaged storage", () => {
    for (const bad of ["", "{", "[]", "null", "7"]) expect(parseReaderAlertsState(bad)).toEqual({});
  });
  it("sends readers only to the network's alerts page, and back only to a path", () => {
    expect(alertsUrl("danvilletimes", "/news/мост")).toBe("https://bayareanewsnetwork.com/alerts?paper=danvilletimes&return=%2Fnews%2F%D0%BC%D0%BE%D1%81%D1%82");
    for (const bad of ["//evil.test", "/\\evil.test", "https://evil.test", undefined]) expect(alertsUrl("a", bad)).toBe("https://bayareanewsnetwork.com/alerts?paper=a");
    expect(alertsAccountUrl("a&b")).toBe("https://bayareanewsnetwork.com/api/paw-auth/resume?next=%2Falerts%3Fpaper%3Da%2526b");
  });
});

describe("ReaderAlerts", () => {
  it("renders the same quiet bell for every reader on the server", () => {
    window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify({ on: true }));
    expect(renderToString(bell())).toContain("Get Walnut Creek Times alerts");
  });
  it("is a quiet bell first, and an invitation from the third story of a section", async () => {
    const events: string[] = [];
    const ui = () => bell({ onEvent: (e: { name: string }) => events.push(e.name) });
    await open("/news/1", ui());
    expect(screen.getByRole("link", { name: "Get Walnut Creek Times alerts" }).getAttribute("href")).toContain("return=%2Fnews%2F1");
    await open("/news/2", ui());
    expect(screen.queryByText("Not now")).toBeNull();
    await open("/news/3", ui());
    expect(screen.getByRole("heading", { name: "Following City Hall?" })).toBeTruthy();
    expect(events).toEqual(["invited"]);
    fireEvent.click(screen.getByText("Not now"));
    expect(screen.getByRole("link", { name: "Get Walnut Creek Times alerts" })).toBeTruthy();
    expect(stored().no).toBe(1);
    await open("/news/4", ui());
    expect(screen.queryByText("Not now")).toBeNull();
  });
  it("keeps no reading history without the reader's functional consent", async () => {
    allowed.functional = false;
    for (const n of [1, 2, 3, 4]) await open(`/news/${n}`);
    expect(screen.queryByText("Not now")).toBeNull();
    expect(stored()).toEqual({});
  });
  it("never invites a reader who has alerts, and shows the way to their settings", async () => {
    window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify({ on: true }));
    for (const n of [1, 2, 3]) await open(`/news/${n}`);
    expect(screen.getByRole("link", { name: "Your alerts" })).toBeTruthy();
  });
  it("follows a newsletter sign-up once, and shows nothing to those who said no", async () => {
    await open("/newsletter", bell({ placement: "newsletter", section: undefined }));
    expect(screen.getByRole("heading", { name: "Want the big stories sooner?" })).toBeTruthy();
    fireEvent.click(screen.getByText("Not now"));
    expect(document.body.textContent).toBe("");
  });
  it("never touches the browser's notification permission", async () => {
    const requestPermission = vi.fn();
    vi.stubGlobal("Notification", { requestPermission, permission: "default" });
    for (const n of [1, 2, 3]) await open(`/news/${n}`);
    fireEvent.click(screen.getByText("Not now"));
    expect(requestPermission).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});

describe("ReaderAlertsMark", () => {
  it("remembers the return mark, cleans the address, and passes it to sister papers only", async () => {
    document.body.innerHTML = "";
    await open("/news/1?x=1#alerts=on", <ReaderAlertsMark />);
    expect(stored().on).toBe(true);
    expect(window.location.hash).toBe("");
    expect(window.location.search).toBe("?x=1");
    const click = (href: string) => {
      const anchor = document.createElement("a");
      anchor.href = href;
      anchor.addEventListener("click", (e) => e.preventDefault());
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      return anchor.href;
    };
    expect(click("https://danvilletimes.com/")).toBe("https://danvilletimes.com/#alerts=on");
    expect(click("https://danvilletimes.com/news/x#comments")).toBe("https://danvilletimes.com/news/x#comments");
    expect(click("https://example.com/")).toBe("https://example.com/");
    expect(click("/news/2")).not.toContain("#alerts");
  });
  it("adds nothing while alerts are off", async () => {
    await open("/", <ReaderAlertsMark />);
    const anchor = document.createElement("a");
    anchor.href = "https://danvilletimes.com/";
    anchor.addEventListener("click", (e) => e.preventDefault());
    document.body.append(anchor);
    anchor.click();
    expect(anchor.href).toBe("https://danvilletimes.com/");
  });
});
