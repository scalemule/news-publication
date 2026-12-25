/** Public community pet contracts. Identity and editorial records never belong in article data. */
export const PET_KINDS = [
  "profile",
  "spotlight",
  "photo",
  "celebration",
  "lost",
  "found",
  "adoption",
  "event",
] as const;
export type PetKind = (typeof PET_KINDS)[number];
export type PetCommunity = { id: string; slug: string; name: string };
export type PetContent = {
  name: string;
  species: string;
  story: string;
  breed: string;
  age_description?: string;
  birthday?: string | null;
  adoption_anniversary?: string | null;
  personality: string;
  activities: string[];
  public_place_id?: string | null;
  category: string;
  attribution: string;
  date?: string | null;
  source?: {
    organization: string;
    official_url: string;
    verified_at?: string | null;
    availability_confirmed: boolean;
  } | null;
  event?: {
    starts_at: string;
    ends_at: string;
    event_type: string;
    cost: "free" | "paid" | "unknown";
    cost_verified: boolean;
  } | null;
  /** Where a neighbor's walk gathers: a public place by name, never an address. */
  meeting_place?: string | null;
};
/** One measured copy of a photo on the public CDN, as ScaleMule Photos made it. */
export type PetPhotoCopy = {
  url: string;
  width: number;
  height: number;
  /** "webp" or "jpeg". */
  format: string;
};
export type PetPhoto = {
  id: string;
  caption: string;
  attribution: string;
  status: string;
  /**
   * The copies ScaleMule Photos made of the photo under the application's rendition policy
   * (platform docs/PHOTOS.md section 8). A page loads these straight from the CDN. A card
   * without them is an older record whose copies are still being made: it is shown through the
   * site's own photo route until they arrive.
   */
  url?: string | null;
  thumb_url?: string | null;
  renditions?: {
    gallery?: PetPhotoCopy[] | null;
    thumbnail?: PetPhotoCopy[] | null;
  } | null;
};
const PHOTOS_CDN_HOST = "cdn-public.scalemule.com";
function isPhotosCopy(copy: unknown): copy is PetPhotoCopy {
  if (!copy || typeof copy !== "object") return false;
  const { url, width, height, format } = copy as Record<string, unknown>;
  if (
    typeof url !== "string" ||
    typeof format !== "string" ||
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    (width as number) <= 0 ||
    (height as number) <= 0
  )
    return false;
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.host === PHOTOS_CDN_HOST &&
      !parsed.username &&
      !parsed.password &&
      !parsed.search &&
      !parsed.hash &&
      parsed.pathname.includes("/anonymous/photos/") &&
      !/[\s,]/.test(url)
    );
  } catch {
    return false;
  }
}
/** What `<picture>` needs to show a photo from the copies ScaleMule Photos made of it. */
export type PetPhotoSources = {
  /** The widest JPEG (else the widest copy): the plain `src`, and a share image. */
  src: string;
  width: number;
  height: number;
  /** `srcset` values, narrowest first; absent when Photos made no copy of that type. */
  webp?: string;
  jpeg?: string;
};
/**
 * The CDN copies of a card's photo as `srcset` values. `undefined` when the card carries none
 * (or anything that is not a ScaleMule Photos copy): the caller then uses the site's photo route.
 * Never builds an address: every one is as the platform answered it.
 */
export function petPhotoSources(
  photo: PetPhoto | null | undefined,
): PetPhotoSources | undefined {
  const gallery = photo?.renditions?.gallery;
  const copies = Array.isArray(gallery) ? gallery.filter(isPhotosCopy) : [];
  if (!copies.length) return undefined;
  const set = (format: string) =>
    copies
      .filter((copy) => copy.format === format)
      .sort((a, b) => a.width - b.width)
      .map((copy) => `${copy.url} ${copy.width}w`)
      .join(", ") || undefined;
  const jpegs = copies.filter((copy) => copy.format === "jpeg");
  const widest = (jpegs.length ? jpegs : copies).reduce((a, b) =>
    b.width > a.width ? b : a,
  );
  return {
    src: widest.url,
    width: widest.width,
    height: widest.height,
    webp: set("webp"),
    jpeg: set("jpeg"),
  };
}
export type PetResource = {
  id: string;
  kind: PetKind;
  area_id: string;
  revision: number;
  content: PetContent;
  media: PetPhoto[];
  expires_at?: string | null;
  reunited_at?: string | null;
  /**
   * "shelter_record": a card made from a shelter's or a public board's own list.
   * "organizer": an event read from the organizer's own published calendar.
   */
  origin?: string | null;
  /** The town the record itself names. `area_id` only says which paper it is local to. */
  locality?: string | null;
  listing?: {
    custody?: "shelter_hold" | "owner_report" | "finder_report" | "public_report" | null;
    named?: boolean;
    happened_on?: string | null;
    place?: string | null;
    shelter?: string | null;
    shelter_phone?: string | null;
    checked_at?: string | null;
  } | null;
};
/**
 * Who a card is from: a neighbor shared it, a person posted a notice, a
 * shelter listed it, or an organizer put it on their own calendar. Nobody
 * should take an organizer's event for a neighbor's post, or the other way.
 */
export function petCredit(resource: PetResource): string | null {
  const who = resource.content.attribution?.trim();
  if (!who) return null;
  if (resource.origin === "organizer")
    return `From ${who}${/s$/i.test(who) ? "’" : "’s"} calendar`;
  if (resource.origin !== "shelter_record") return `Shared by ${who}`;
  const custody = resource.listing?.custody;
  return custody && custody !== "shelter_hold"
    ? `Posted by ${who}`
    : `From ${who}`;
}
/** The heading of a pet's own page. */
export function petHeadline(resource: PetResource): string {
  const c = resource.content;
  if (c.category === "memorial") return `Remembering ${c.name}.`;
  if (resource.kind === "lost" || resource.kind === "found") {
    // An unnamed notice is already called "Found cat".
    if (resource.listing?.named === false) return `${c.name}.`;
    return `${resource.kind === "lost" ? "Lost" : "Found"}: ${c.name}.`;
  }
  // An event is called what its organizer called it.
  if (resource.kind === "event") return c.name;
  return `Meet ${c.name}.`;
}
/** A walk a neighbor lists: an event of type "walk" that names a public place
 * to meet in place of an official organization. */
export function isNeighborWalk(resource: {
  kind: string;
  content: PetContent;
}): boolean {
  const c = resource.content;
  return (
    resource.kind === "event" &&
    !c.source &&
    Boolean(c.meeting_place?.trim()) &&
    c.event?.event_type === "walk"
  );
}
/** How long a neighbor's walk can be listed for, in minutes, with what the form calls each. */
export const WALK_LENGTHS = [
  [30, "30 minutes"],
  [45, "45 minutes"],
  [60, "1 hour"],
  [90, "1 hour 30 minutes"],
  [120, "2 hours"],
  [180, "3 hours"],
  [240, "4 hours"],
] as const;
export const WALK_PLACE_MAX = 120;
/** How far ahead a walk can be listed, in days, unless the community says otherwise. */
export const WALK_DAYS_AHEAD = 60;
/** The longest a walk can last, in hours, unless the community says otherwise. */
export const WALK_LONGEST_HOURS = 4;
/** A pet community's rules for walks its neighbors list. A community without
 * them (`config.neighbor_walks` unset) takes none. */
export type NeighborWalkRules = {
  longest_hours?: number | null;
  days_ahead?: number | null;
};
// The store's rule for a walk, said before the form is sent. Keep the two in
// step: scalemule-knowledge `community_maps/pets/model.rs`.
const WALK_INVISIBLE =
  /[\p{Cc}\u00ad\u034f\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/u;
const WALK_STREET_WORDS = new Set(
  "st street ave av avenue rd road blvd boulevard dr drive ln lane ct court way pl place ter terrace cir circle apt apartment unit suite ste".split(
    " ",
  ),
);
const WALK_CONTACT_WORDS = new Set(
  "instagram insta ig telegram whatsapp snapchat tiktok wechat venmo gmail yahoo hotmail outlook dm".split(
    " ",
  ),
);
/** Text as a person reads it: compatibility form, lower case, without the
 * joiners and variation marks that sit unseen between two characters. */
function walkAsRead(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u200c\u200d\ufe00-\ufe0f\u{e0100}-\u{e01ef}]/gu, "")
    .replace(/\u3002/g, ".")
    .toLowerCase();
}
const walkBare = (word: string) =>
  word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
/** "12", "12b", "12-50": a number as it stands on a house. */
function walkHouseNumber(word: string): boolean {
  const bare = walkBare(word);
  return (
    /^\p{N}[\p{N}\p{L}-]*$/u.test(bare) &&
    (bare.match(/\p{L}/gu) || []).length <= 1
  );
}
/** A link, a mailbox or a handle. */
function walkReachesAPerson(plain: string): boolean {
  if (/[@\\_]|\/\/|http|www\.|dot com/.test(plain)) return true;
  for (const word of plain.split(/\s+/)) {
    if (
      WALK_CONTACT_WORDS.has(walkBare(word)) ||
      (word.includes(".") && word.includes("/")) ||
      /^\.[\p{L}\p{N}]/u.test(word)
    )
      return true;
  }
  // A dot inside a word, unless it joins initials ("J.F.K.") or a decimal.
  for (const [, before, after] of plain.matchAll(
    /([\p{L}\p{N}]+)(?=\.([\p{L}\p{N}]+))/gu,
  )) {
    const initials =
      Array.from(before).length === 1 && Array.from(after).length === 1;
    const decimal = /^\p{N}+$/u.test(before) && /^\p{N}+$/u.test(after);
    if (!initials && !decimal) return true;
  }
  return false;
}
/** Seven or more digits written together or in groups: a phone number. */
function walkPhoneNumber(plain: string): boolean {
  let digits = 0;
  for (const c of plain) {
    if (/\p{N}/u.test(c)) {
      if (++digits >= 7) return true;
    } else if (!/[\s\-.()+]/.test(c)) digits = 0;
  }
  return false;
}
/** Why a meeting place cannot be listed, or "" when it can. */
export function walkPlaceProblem(value: string): string {
  const text = value.split(/\s+/).filter(Boolean).join(" ");
  if (!text) return "Say where the walk meets.";
  if (Array.from(text).length > WALK_PLACE_MAX)
    return `Keep the place to ${WALK_PLACE_MAX} characters.`;
  const name =
    "Name a public place, such as a park entrance. Leave out street numbers and phone numbers.";
  if (WALK_INVISIBLE.test(text) || !/\p{L}/u.test(text)) return name;
  const plain = walkAsRead(text);
  if (/[@＠﹫#]/.test(text) || plain.includes("#") || walkReachesAPerson(plain))
    return "Name the place in plain words. Leave out links, email addresses, @ and #.";
  // Three numerals in a row, or more than four in all.
  if (/\p{N}{3}/u.test(plain) || (plain.match(/\p{N}/gu) || []).length > 4)
    return name;
  // A house number first, or a number beside a street word in the same clause.
  const words = plain.split(/\s+/);
  const street = (word?: string) =>
    word !== undefined && WALK_STREET_WORDS.has(walkBare(word));
  const endsClause = (word: string) => /[,;]$/.test(word);
  if (walkHouseNumber(words[0])) return name;
  for (let at = 0; at < words.length; at++) {
    if (!walkHouseNumber(words[at])) continue;
    let follows = false;
    if (!endsClause(words[at]))
      for (const next of words.slice(at + 1, at + 4)) {
        if (street(next)) follows = true;
        if (follows || endsClause(next)) break;
      }
    if (follows || (at > 0 && street(words[at - 1]))) return name;
  }
  return "";
}
/** Why a walk's description cannot be listed, or "" when it can: neighbors
 * join by coming to the place, so it carries no way to reach the host. */
export function walkWordsProblem(value: string): string {
  const plain = walkAsRead(value);
  return /[\u00ad\u034f\u061c\u115f\u1160\u180e\u200b\u200e\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufeff\uffa0]/u.test(
    value,
  ) ||
    walkReachesAPerson(plain) ||
    walkPhoneNumber(plain)
    ? "Leave out phone numbers, links and other ways to reach you. Neighbors join by coming to the place."
    : "";
}
/** What a neighbor's walk is called on cards and pages. */
export function walkName(place: string): string {
  const text = place.split(/\s+/).filter(Boolean).join(" ");
  return Array.from("Dog walk at " + text)
    .slice(0, 100)
    .join("")
    .trim();
}
/** A shelter's own line, for a link and for reading: "+19256088400" → "(925) 608-8400". */
export function shelterPhone(
  resource: PetResource,
): { href: string; text: string } | null {
  const line = resource.listing?.shelter_phone;
  const digits = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(line || "");
  if (!line || !digits) return null;
  return {
    href: `tel:${line}`,
    text: `(${digits[1]}) ${digits[2]}-${digits[3]}`,
  };
}
/** The town printed on a card: the record's own town, or else the view's community. */
export function petPlace(resource: PetResource, community: string): string {
  return resource.locality?.trim() || community;
}
export type OwnPetResource = PetResource & {
  visibility: "public" | "private";
  status:
    | "draft"
    | "submitted"
    | "reviewing"
    | "changes_requested"
    | "approved"
    | "published"
    | "rejected"
    | "removed";
  review_note: string;
  profile_id?: string | null;
};
export type PetPreferences = {
  home_area_id: string | null;
  followed_area_ids: string[];
  categories: string[];
  email_enabled: boolean;
  frequency: "immediate" | "daily" | "weekly" | null;
};
export type PetPreferenceRecord = {
  revision: number;
  preferences: PetPreferences;
};
export const PET_NOTIFICATION_CATEGORIES = [
  ["lost_found", "Lost & found"],
  ["walks", "Paw Walks"],
  ["adoption_events", "Adoption events"],
  ["celebrations", "Pet celebrations"],
  ["spotlight", "Paw of the Week"],
  ["community", "Community information"],
] as const;
export type PetReference = {
  collection_slug: string;
  id: string;
  kind: PetKind;
};
export const PET_PHOTO_CATEGORIES = [
  ["cute", "Cute pets"],
  ["funny", "Funny moments"],
  ["adventures", "Adventures"],
  ["senior", "Senior pets"],
  ["rescue", "Rescue stories"],
  ["young", "Puppies & kittens"],
  ["unusual", "Unusual pets"],
  ["friends", "Best friends"],
  ["holiday", "Holiday pets"],
] as const;
export const PET_CELEBRATIONS = [
  ["birthday", "Pet birthday"],
  ["adoption_anniversary", "Adoption anniversary"],
  ["welcome_home", "Welcome home"],
  ["rescue_story", "Rescue story"],
  ["happy_reunion", "Happy reunion"],
  ["memorial", "Memorial tribute"],
] as const;
export const PET_SAFETY = {
  recovery:
    "Bay Area Paw does not independently verify pet ownership. A report is a contributor’s account. Never send money or verification codes to someone claiming to have found a pet. Keep microchip numbers and ownership evidence private.",
  walks:
    "Walks are independently organized. Bay Area Paw does not supervise meetups or guarantee participants’ safety. Meet in a public place, follow leash rules and respect other people and animals.",
  adoption:
    "Contact the named shelter or rescue for current availability, eligibility and adoption arrangements. Bay Area Paw is not the adoption agency and does not collect adoption payments.",
  wellness:
    "Wellness information is educational. Contact a veterinarian for advice about your pet.",
} as const;
export const PET_UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const PET_SLUG = /^[a-z0-9][a-z0-9-]{0,190}$/;

export function petReferences(metadata: unknown): PetReference[] {
  const entries =
    metadata && typeof metadata === "object"
      ? (metadata as Record<string, unknown>).pet_resources
      : null;
  if (!Array.isArray(entries)) return [];
  return entries.slice(0, 12).flatMap((v: unknown) => {
    if (!v || typeof v !== "object") return [];
    const r = v as Record<string, unknown>;
    return typeof r.collection_slug === "string" &&
      PET_SLUG.test(r.collection_slug) &&
      typeof r.id === "string" &&
      PET_UUID.test(r.id) &&
      PET_KINDS.includes(r.kind as PetKind)
      ? [
          {
            collection_slug: r.collection_slug,
            id: r.id,
            kind: r.kind as PetKind,
          },
        ]
      : [];
  });
}
/** Selection is constrained to server-resolved publication coverage. No geolocation required. */
export function resolvePetCommunity(
  areas: readonly PetCommunity[],
  selected?: string | null,
  preference?: string | null,
  publicationDefault?: string | null,
): PetCommunity | undefined {
  if (selected === "" || (selected === undefined && preference === "all")) return undefined;
  for (const candidate of [selected, preference, publicationDefault]) {
    const found = areas.find(
      (area) => area.id === candidate || area.slug === candidate,
    );
    if (found) return found;
  }
  return undefined; // "All communities" preserves regional coverage, including Tri-Valley.
}
export function safePetLink(raw: string): string | undefined {
  if (raw.startsWith("/") && !raw.startsWith("//") && !/[\\\r\n]/.test(raw))
    return raw;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" && !url.username && !url.password
      ? url.href
      : undefined;
  } catch {
    return undefined;
  }
}
export function adoptionAvailability(
  source: PetContent["source"],
  now = Date.now(),
): "confirmed" | "check_with_organization" {
  const at = source?.verified_at ? Date.parse(source.verified_at) : NaN;
  return source?.availability_confirmed &&
    Number.isFinite(at) &&
    at <= now &&
    now - at <= 86400000
    ? "confirmed"
    : "check_with_organization";
}
export function petProfileMetadata(
  resource: PetResource | null,
  canonicalUrl: string,
  photoUrl?: string,
) {
  const canonical = safePetLink(canonicalUrl);
  if (!resource || !canonical?.startsWith("https://"))
    return {
      title: "Pet profile unavailable",
      robots: { index: false, follow: false },
    };
  return {
    title: `Meet ${resource.content.name}`,
    description: Array.from(resource.content.story).slice(0, 180).join(""),
    alternates: { canonical },
    openGraph: {
      title: `Meet ${resource.content.name}`,
      description: resource.content.story,
      url: canonical,
      ...(photoUrl && safePetLink(photoUrl)
        ? { images: [{ url: photoUrl, alt: resource.content.name }] }
        : {}),
    },
  };
}

export type PawWalkDetails = {
  duration_minutes: number;
  distance_km?: number;
  leash: "required" | "venue_rules";
  size_guidance: string;
  accessibility: string;
};
/** Added to the existing Meet model; booking, participants, cancellation and rooms remain Meet-owned. */
export function preparePawWalk(value: Partial<PawWalkDetails>): PawWalkDetails {
  if (
    !Number.isInteger(value.duration_minutes) ||
    value.duration_minutes! < 10 ||
    value.duration_minutes! > 240
  )
    throw new Error("Choose a walk duration from 10 to 240 minutes.");
  if (
    value.distance_km !== undefined &&
    (!Number.isFinite(value.distance_km) ||
      value.distance_km < 0 ||
      value.distance_km > 30)
  )
    throw new Error("Choose a walking distance from 0 to 30 km.");
  if (value.leash !== "required" && value.leash !== "venue_rules")
    throw new Error("Choose the leash requirements.");
  for (const field of [value.size_guidance, value.accessibility])
    if (typeof field !== "string" || Array.from(field).length > 500)
      throw new Error("Keep walk guidance within 500 characters.");
  return {
    duration_minutes: value.duration_minutes!,
    distance_km: value.distance_km,
    leash: value.leash,
    size_guidance: value.size_guidance!,
    accessibility: value.accessibility!,
  };
}
