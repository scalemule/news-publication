import { describe, expect, it } from "vitest";
import {
  localPublications,
  listedPublications,
  communityPublications,
  topicalPublications,
  publicationsByProximity,
  findPublicationBySlug,
  findPublicationByHost,
  getNetworkPublicationUrl,
  getNetworkReaderHandoffUrl,
  isNetworkHostname,
  NETWORK_PARENT,
} from "./network";

describe("publication network", () => {
  it("defines the parent institutional network entity", () => {
    expect(NETWORK_PARENT.name).toBe("Bay Area News Network");
    expect(NETWORK_PARENT.url).toBe("https://bayareanewsnetwork.com");
    expect(NETWORK_PARENT.brandSlogan).toBe("Bringing communities closer.");
    expect(NETWORK_PARENT.publicationSlogan).toBe("Local stories. Stronger communities.");
    expect(NETWORK_PARENT.principles.length).toBe(6);
  });

  it("includes all 32 publications in the Bay Area network", () => {
    expect(localPublications.length).toBe(32);
    const slugs = localPublications.map((p) => p.slug);
    expect(slugs[0]).toBe("lazytensor"); // the technology title opens the network bar
    expect(slugs).toContain("bayareachronicle");
    expect(slugs).toContain("walnutcreektimes");
    expect(slugs).toContain("danvilletimes");
    expect(slugs).toContain("sanramontimes");
    expect(slugs).toContain("alamoweekly");
    expect(slugs).toContain("diablovalleynews");
    expect(slugs).toContain("trivalleyweekly");
    expect(slugs).toContain("concordchronicle");
    expect(slugs).toContain("lamorindapost");
    expect(slugs).toContain("eastbaypost");
    expect(slugs).toContain("napagate");
    expect(slugs).toContain("sfwall");
    expect(slugs).toContain("sanjosewall");
    expect(slugs).toContain("halfmoonbaynews");
    expect(slugs).toContain("blackhawkweekly");
    expect(slugs).toContain("moragaweekly");
    expect(slugs).toContain("alamedaweekly");
    expect(slugs).toContain("fremontdaily");
    expect(slugs).toContain("mountainviewtribune");
    expect(slugs).toContain("paloaltowire");
    expect(slugs).toContain("redwoodcitypost");
    expect(slugs).toContain("sunnyvaletribune");
    expect(slugs).toContain("menloparkwire");
    expect(slugs).toContain("fresnogate");
    expect(slugs).toContain("athertonnews");
    expect(slugs).toContain("morganhillpost");
    expect(slugs).toContain("berkeleychronicle");
    expect(slugs).toContain("oaklandvoice");
    expect(slugs).toContain("sausalitoweekly");
    expect(slugs).toContain("millvalleyweekly");
    expect(slugs).toContain("larkspurnews");
  });

  it("filters listed and community publications correctly", () => {
    expect(listedPublications.length).toBe(32);
    expect(communityPublications.length).toBe(30); // excludes bayareachronicle and the topical title
    expect(communityPublications.some((p) => p.slug === "bayareachronicle")).toBe(false);
    expect(communityPublications.some((p) => p.slug === "lazytensor")).toBe(false);
    expect(communityPublications.some((p) => p.slug === "sfwall")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "sanjosewall")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "halfmoonbaynews")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "blackhawkweekly")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "moragaweekly")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "alamedaweekly")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "fremontdaily")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "mountainviewtribune")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "paloaltowire")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "redwoodcitypost")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "sunnyvaletribune")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "menloparkwire")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "fresnogate")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "athertonnews")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "morganhillpost")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "berkeleychronicle")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "oaklandvoice")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "sausalitoweekly")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "millvalleyweekly")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "larkspurnews")).toBe(true);
    expect(communityPublications.some((p) => p.slug === "napagate")).toBe(true);
    expect(topicalPublications.map((p) => p.slug)).toEqual(["lazytensor"]);
    expect(findPublicationBySlug("lazytensor")?.kind).toBe("topical");
    expect(findPublicationBySlug("lazytensor")?.focus).toBe("AI & Technology");
  });

  it("orders each paper's network menu nearest first between fixed ends", () => {
    const order = (slug: string) => publicationsByProximity(slug).map((p) => p.slug);
    expect(order("concordchronicle")).toEqual([
      "lazytensor", "concordchronicle", "walnutcreektimes", "diablovalleynews", "alamoweekly", "lamorindapost", "danvilletimes",
      "blackhawkweekly", "moragaweekly", "sanramontimes", "berkeleychronicle", "oaklandvoice", "eastbaypost", "alamedaweekly", "trivalleyweekly", "sausalitoweekly", "sfwall", "fremontdaily", "larkspurnews", "millvalleyweekly", "redwoodcitypost", "athertonnews", "menloparkwire", "paloaltowire", "mountainviewtribune", "sunnyvaletribune", "halfmoonbaynews", "sanjosewall", "morganhillpost", "fresnogate", "bayareachronicle", "napagate",
    ]);
    expect(order("sfwall").slice(0, 4)).toEqual(["lazytensor", "sfwall", "sausalitoweekly", "eastbaypost"]);
    expect(order("sanjosewall").slice(0, 4)).toEqual(["lazytensor", "sanjosewall", "sunnyvaletribune", "mountainviewtribune"]);
    expect(order("halfmoonbaynews").slice(0, 4)).toEqual(["lazytensor", "halfmoonbaynews", "redwoodcitypost", "athertonnews"]);
    expect(order("blackhawkweekly").slice(0, 4)).toEqual(["lazytensor", "blackhawkweekly", "sanramontimes", "danvilletimes"]);
    expect(order("moragaweekly").slice(0, 4)).toEqual(["lazytensor", "moragaweekly", "lamorindapost", "alamoweekly"]);
    expect(order("alamedaweekly").slice(0, 4)).toEqual(["lazytensor", "alamedaweekly", "eastbaypost", "oaklandvoice"]);
    expect(order("fremontdaily").slice(0, 4)).toEqual(["lazytensor", "fremontdaily", "paloaltowire", "trivalleyweekly"]);
    expect(order("mountainviewtribune").slice(0, 4)).toEqual(["lazytensor", "mountainviewtribune", "sunnyvaletribune", "paloaltowire"]);
    expect(order("paloaltowire").slice(0, 4)).toEqual(["lazytensor", "paloaltowire", "menloparkwire", "athertonnews"]);
    expect(order("redwoodcitypost").slice(0, 4)).toEqual(["lazytensor", "redwoodcitypost", "athertonnews", "menloparkwire"]);
    expect(order("sunnyvaletribune").slice(0, 4)).toEqual(["lazytensor", "sunnyvaletribune", "mountainviewtribune", "paloaltowire"]);
    expect(order("menloparkwire").slice(0, 4)).toEqual(["lazytensor", "menloparkwire", "athertonnews", "paloaltowire"]);
    expect(order("athertonnews").slice(0, 4)).toEqual(["lazytensor", "athertonnews", "menloparkwire", "redwoodcitypost"]);
    expect(order("morganhillpost").slice(0, 4)).toEqual(["lazytensor", "morganhillpost", "sanjosewall", "sunnyvaletribune"]);
    expect(order("berkeleychronicle").slice(0, 4)).toEqual(["lazytensor", "berkeleychronicle", "oaklandvoice", "eastbaypost"]);
    expect(order("oaklandvoice").slice(0, 4)).toEqual(["lazytensor", "oaklandvoice", "eastbaypost", "alamedaweekly"]);
    expect(order("sausalitoweekly").slice(0, 4)).toEqual(["lazytensor", "sausalitoweekly", "millvalleyweekly", "larkspurnews"]);
    expect(order("millvalleyweekly").slice(0, 4)).toEqual(["lazytensor", "millvalleyweekly", "larkspurnews", "sausalitoweekly"]);
    expect(order("larkspurnews").slice(0, 4)).toEqual(["lazytensor", "larkspurnews", "millvalleyweekly", "sausalitoweekly"]);
    expect(order("fresnogate").slice(0, 4)).toEqual(["lazytensor", "fresnogate", "morganhillpost", "sanjosewall"]);
    expect(order("sanramontimes").slice(0, 4)).toEqual(["lazytensor", "sanramontimes", "blackhawkweekly", "danvilletimes"]);
    // Napa Gate's own menu still opens with Lazy Tensor and itself, then its nearest neighbours.
    expect(order("napagate")).toEqual([
      "lazytensor", "napagate", "larkspurnews", "concordchronicle", "walnutcreektimes", "berkeleychronicle", "millvalleyweekly", "lamorindapost", "sausalitoweekly", "moragaweekly", "diablovalleynews", "oaklandvoice", "alamoweekly",
      "eastbaypost", "alamedaweekly", "danvilletimes", "sfwall", "blackhawkweekly", "sanramontimes", "trivalleyweekly", "fremontdaily", "redwoodcitypost", "athertonnews", "halfmoonbaynews", "menloparkwire", "paloaltowire", "mountainviewtribune", "sunnyvaletribune", "sanjosewall", "morganhillpost", "fresnogate", "bayareachronicle",
    ]);
    expect(order("lazytensor")).toEqual([
      "lazytensor", "concordchronicle", "walnutcreektimes", "lamorindapost", "alamoweekly", "danvilletimes", "sanramontimes",
      "diablovalleynews", "trivalleyweekly", "eastbaypost", "sfwall", "sanjosewall", "halfmoonbaynews", "blackhawkweekly", "moragaweekly", "alamedaweekly", "fremontdaily", "mountainviewtribune", "paloaltowire", "redwoodcitypost", "sunnyvaletribune", "menloparkwire", "fresnogate", "athertonnews", "morganhillpost", "berkeleychronicle", "oaklandvoice", "sausalitoweekly", "millvalleyweekly", "larkspurnews", "bayareachronicle", "napagate",
    ]);
    for (const publication of listedPublications) {
      const menu = order(publication.slug);
      expect(menu[0]).toBe("lazytensor");
      expect(menu.indexOf(publication.slug)).toBeLessThanOrEqual(1);
      if (publication.slug !== "napagate") expect(menu.at(-1)).toBe("napagate");
      expect([...menu].sort()).toEqual(listedPublications.map((p) => p.slug).sort());
    }
    expect(order("unknown")[0]).toBe("lazytensor");
    expect(order("unknown").at(-1)).toBe("napagate");
    expect(communityPublications.every((p) => p.center)).toBe(true);
  });

  it("finds publications by slug", () => {
    const bac = findPublicationBySlug("bayareachronicle");
    expect(bac?.name).toBe("Bay Area Chronicle");
    expect(bac?.url).toBe("https://bayareachronicle.com");

    const wct = findPublicationBySlug("walnutcreektimes");
    expect(wct?.name).toBe("Walnut Creek Times");
  });

  it("finds publications by hostname", () => {
    const danville = findPublicationByHost("danvilletimes.com");
    expect(danville?.slug).toBe("danvilletimes");

    const preview = findPublicationByHost("danvilletimes.napsite.com");
    expect(preview?.slug).toBe("danvilletimes");
  });

  it("decorates network URLs for cross-domain navigation", () => {
    const url = getNetworkPublicationUrl("alamoweekly");
    expect(url).toBeTruthy();
    expect(url).toContain("https://alamoweekly.com/");
  });

  it("builds fixed handoff URLs for all 32 network publications", () => {
    expect(localPublications).toHaveLength(32);
    for (const publication of localPublications) {
      expect(getNetworkReaderHandoffUrl(publication.slug)).toBe(`${publication.url}/api/news/network-handoff`);
    }
    expect(getNetworkReaderHandoffUrl("sanramontimes.evil.test")).toBeNull();
    expect(getNetworkReaderHandoffUrl("https://evil.test")).toBeNull();
  });

  it("identifies network hostnames across all 32 publications", () => {
    expect(isNetworkHostname("lazytensor.com")).toBe(true);
    expect(isNetworkHostname("www.lazytensor.com")).toBe(true);
    expect(isNetworkHostname("bayareachronicle.com")).toBe(true);
    expect(isNetworkHostname("www.bayareachronicle.com")).toBe(true);
    expect(isNetworkHostname("concordchronicle.com")).toBe(true);
    expect(isNetworkHostname("walnutcreektimes.com")).toBe(true);
    expect(isNetworkHostname("lamorindapost.com")).toBe(true);
    expect(isNetworkHostname("alamoweekly.com")).toBe(true);
    expect(isNetworkHostname("danvilletimes.com")).toBe(true);
    expect(isNetworkHostname("sanramontimes.com")).toBe(true);
    expect(isNetworkHostname("diablovalleynews.com")).toBe(true);
    expect(isNetworkHostname("trivalleyweekly.com")).toBe(true);
    expect(isNetworkHostname("eastbaypost.com")).toBe(true);
    expect(isNetworkHostname("napagate.com")).toBe(true);
    expect(isNetworkHostname("sfwall.com")).toBe(true);
    expect(isNetworkHostname("sanjosewall.com")).toBe(true);
    expect(isNetworkHostname("halfmoonbaynews.com")).toBe(true);
    expect(isNetworkHostname("blackhawkweekly.com")).toBe(true);
    expect(isNetworkHostname("moragaweekly.com")).toBe(true);
    expect(isNetworkHostname("alamedaweekly.com")).toBe(true);
    expect(isNetworkHostname("fremontdaily.com")).toBe(true);
    expect(isNetworkHostname("mountainviewtribune.com")).toBe(true);
    expect(isNetworkHostname("paloaltowire.com")).toBe(true);
    expect(isNetworkHostname("redwoodcitypost.com")).toBe(true);
    expect(isNetworkHostname("sunnyvaletribune.com")).toBe(true);
    expect(isNetworkHostname("menloparkwire.com")).toBe(true);
    expect(isNetworkHostname("fresnogate.com")).toBe(true);
    expect(isNetworkHostname("athertonnews.com")).toBe(true);
    expect(isNetworkHostname("morganhillpost.com")).toBe(true);
    expect(isNetworkHostname("berkeleychronicle.com")).toBe(true);
    expect(isNetworkHostname("oaklandvoice.com")).toBe(true);
    expect(isNetworkHostname("sausalitoweekly.com")).toBe(true);
    expect(isNetworkHostname("millvalleyweekly.com")).toBe(true);
    expect(isNetworkHostname("larkspurnews.com")).toBe(true);
    expect(isNetworkHostname("preview.napsite.com")).toBe(true);

    expect(isNetworkHostname("google.com")).toBe(false);
    expect(isNetworkHostname("facebook.com")).toBe(false);
    expect(isNetworkHostname("nytimes.com")).toBe(false);
  });
});
