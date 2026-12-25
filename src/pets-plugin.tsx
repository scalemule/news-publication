/** Native server-rendered pet pages. The host supplies its existing reader session. */
import React from "react";
import { petRequest, type PetScope } from "./pets-server";
import {
  PET_UUID,
  PET_SAFETY,
  petCredit,
  petHeadline,
  isNeighborWalk,
  petPlace,
  shelterPhone,
  petPhotoSources,
  safePetLink,
  resolvePetCommunity,
  type NeighborWalkRules,
  type PetCommunity,
  type PetResource,
  type OwnPetResource,
  type PetPreferenceRecord,
} from "./pets";
import {
  PawMark,
  PetProfileCard,
  PetCelebrationCard,
  LostPetNotice,
  AdoptionListingCard,
  PetEventCard,
} from "./pets-view";
// Separate package entry points preserve React Server Component/client boundaries.
import {
  PetSignIn,
  PetOwnerActions,
  PetSubmissionForm,
  PetWalkForm,
} from "@scalemule/news-publication/pets-forms";
import {
  PetPreferencesForm,
  PetSignOut,
  PetResourceActions,
} from "@scalemule/news-publication/pets-interactions";

export type PetPluginPaths = {
  home: string;
  account: string;
  submit: string;
  resource: string;
  browse: string;
};
export const publicationPetPaths: PetPluginPaths = {
  home: "/pets",
  account: "/pets/account",
  submit: "/pets/submit",
  resource: "/pets",
  browse: "/pets/browse",
};
export const standalonePetPaths: PetPluginPaths = {
  home: "/",
  account: "/account",
  submit: "/submit",
  resource: "/pets",
  browse: "/browse",
};
type Collection = {
  areas: PetCommunity[];
  submission_policy: { version: string; text: string; guidelines: string };
  /** Set when the community lets its neighbors list dog walks. */
  config?: { neighbor_walks?: NeighborWalkRules | null };
};
export function petCollectionRequest<T>(scope: PetScope, suffix = "") {
  return petRequest<T>(
    scope,
    `/v1/knowledge/community-maps/collections/${scope.collectionSlug}${suffix}`,
  );
}
export async function petReaderAuthenticated(scope: PetScope) {
  if (!scope.accessToken) return false;
  try {
    const me = await petRequest<{ id: string; email_verified: boolean; phone_verified?: boolean }>(
      scope,
      "/v1/auth/me",
    );
    return Boolean(me.id && (me.email_verified === true || (scope.acceptVerifiedPhone && me.phone_verified === true)));
  } catch {
    return false;
  }
}
function Shell({
  paths,
  children,
  signedIn,
}: {
  paths: PetPluginPaths;
  children: React.ReactNode;
  signedIn?: boolean;
}) {
  return (
    <div className="paw">
      <header className="paw-page-heading">
        <a className="paw-brand" href={paths.home}>
          <PawMark />
          Bay Area Paw
        </a>
        <div className="paw-form-actions">
          <a href={paths.account}>My pets</a>
          {signedIn && <PetSignOut returnTo={paths.home} />}
        </div>
      </header>
      {children}
      <footer className="paw-footer paw-page-footer">
        <a href={paths.home} className="paw-brand">
          <PawMark size={28} />
          Bay Area Paw
        </a>
        <p>Happier pets. Closer communities.</p>
        <a href={paths.home}>Back to your community</a>
      </footer>
    </div>
  );
}
function LoadError({
  error,
  retry,
  account,
}: {
  error: unknown;
  retry: string;
  account: string;
}) {
  const status =
    error && typeof error === "object" && "status" in error
      ? error.status
      : undefined;
  if (status === 401 || status === 403)
    return (
      <div className="paw-load-error" role="status">
        <h2>Reconnect your community account.</h2>
        <p>
          Your network sign-in gives you access to your pets across
          participating publications.
        </p>
        <PetSignIn returnTo={retry} />
      </div>
    );
  return (
    <div className="paw-load-error" role="status">
      <h2>We couldn’t open your pet community.</h2>
      <p>
        {status === 429
          ? "There have been several requests in a short time. Wait a moment, then try again."
          : "The connection is temporarily unavailable. Try loading this page again to continue."}
      </p>
      <div className="paw-form-actions">
        <a className="paw-button" href={retry}>
          Try again
        </a>
        {retry !== account && (
          <a className="paw-text-link" href={account}>
            Back to My pets
          </a>
        )}
      </div>
    </div>
  );
}
export async function PetAccountPage({
  scope,
  signedIn,
  paths = publicationPetPaths,
  after,
  signInEnabled = true,
}: {
  scope: PetScope;
  signedIn: boolean;
  paths?: PetPluginPaths;
  after?: string;
  signInEnabled?: boolean;
}) {
  let body: React.ReactNode;
  if (!signedIn)
    body = signInEnabled ? (
      <PetSignIn returnTo={paths.account} />
    ) : (
      <p>Community sign-in is being prepared. Public browsing is open.</p>
    );
  else
    try {
      const [own, preferences, collection] = await Promise.all([
        petCollectionRequest<{
          items: OwnPetResource[];
          next_cursor: string | null;
        }>(
          scope,
          "/pets/mine" +
            (after && PET_UUID.test(after) ? "?after=" + after : ""),
        ),
        petCollectionRequest<
          PetPreferenceRecord & { communities?: PetCommunity[] }
        >(scope, "/pets/preferences"),
        petCollectionRequest<Collection>(scope),
      ]);
      body = (
        <>
          <p className="paw-intro">
            A home for their stories, wherever you read your local news.
          </p>
          {!own.items.length && (
            <p>
              Your pet’s story starts here. Create a private profile or share a
              contribution with the community.
            </p>
          )}
          {own.items.map((resource) => (
            <article className="paw-account-row" key={resource.id}>
              <h2>{resource.content.name}</h2>
              <p>
                {resource.visibility === "private"
                  ? "Private — only you"
                  : resource.status === "published"
                    ? "Editorially published; visibility follows its scheduled dates"
                    : resource.status.replaceAll("_", " ")}
              </p>
              {resource.review_note && (
                <p>Editorial note: {resource.review_note}</p>
              )}
              <PetOwnerActions resource={resource} submitUrl={paths.submit} />
            </article>
          ))}
          {own.next_cursor && (
            <a href={paths.account + "?after=" + own.next_cursor}>
              More contributions
            </a>
          )}
          <p>
            <a className="paw-button" href={paths.submit}>
              Add a pet or story
            </a>
          </p>
          <PetPreferencesForm
            record={preferences}
            communities={preferences.communities || collection.areas}
          />
        </>
      );
    } catch (error) {
      body = (
        <LoadError
          error={error}
          retry={paths.account}
          account={paths.account}
        />
      );
    }
  return (
    <Shell paths={paths} signedIn={signedIn}>
      <section className="paw-story">
        <p className="paw-eyebrow">Your community account</p>
        <h1>A home for your pets.</h1>
        {body}
      </section>
    </Shell>
  );
}
export async function PetSubmitPage({
  scope,
  signedIn,
  paths = publicationPetPaths,
  edit,
  community,
  kind,
  submissionsEnabled = true,
}: {
  scope: PetScope;
  signedIn: boolean;
  paths?: PetPluginPaths;
  edit?: string;
  community?: string;
  /** "walk" opens the form for a neighbor's dog walk. */
  kind?: string;
  submissionsEnabled?: boolean;
}) {
  let form: React.ReactNode;
  const walk = kind === "walk" && !edit;
  const walks = paths.browse + "/walks";
  const next =
    paths.submit +
    "?" +
    new URLSearchParams({
      ...(walk ? { kind: "walk" } : {}),
      ...(edit ? { edit } : {}),
      ...(community ? { community } : {}),
    });
  if (!submissionsEnabled)
    form = (
      <section className="paw-form">
        <h1>We’re getting ready to meet your pets.</h1>
        <p>
          Contributions will open when our local review team and photo-sharing
          experience are ready.
        </p>
      </section>
    );
  else if (!signedIn)
    form = (
      <section className="paw-form">
        {walk ? (
          <>
            <h1>List a dog walk.</h1>
            <p>Sign in to list a walk for your neighbors.</p>
          </>
        ) : (
          <h1>
            A familiar sign-in.
            <br />A new place to belong.
          </h1>
        )}
        <PetSignIn returnTo={next} />
      </section>
    );
  else
    try {
      const [collection, own, initial, preferences] = await Promise.all([
        petCollectionRequest<Collection>(scope),
        petCollectionRequest<{ items: OwnPetResource[] }>(scope, "/pets/mine"),
        edit && PET_UUID.test(edit)
          ? petCollectionRequest<OwnPetResource>(scope, "/pets/mine/" + edit)
          : undefined,
        edit
          ? petCollectionRequest<
              PetPreferenceRecord & { communities?: PetCommunity[] }
            >(scope, "/pets/preferences")
          : undefined,
      ]);
      const currentHome = preferences?.communities?.find(
        (a) => a.id === initial?.area_id,
      );
      const editCommunities =
        currentHome && !collection.areas.some((a) => a.id === currentHome.id)
          ? [...collection.areas, currentHome]
          : collection.areas;
      const walkRules = collection.config?.neighbor_walks;
      form =
        edit && !initial ? (
          <p>This contribution is unavailable. Open it from My pets.</p>
        ) : (walk || (initial && isNeighborWalk(initial))) && !walkRules ? (
          <section className="paw-form">
            <h1>Walks are not open here yet.</h1>
            <p>
              This community does not take walks from neighbors yet. You can
              still see the walks that are listed.
            </p>
            <a className="paw-button" href={walks}>
              See walks
            </a>
          </section>
        ) : walk || (initial && isNeighborWalk(initial)) ? (
          <PetWalkForm
            rules={walkRules}
            communities={editCommunities}
            policy={collection.submission_policy}
            initial={initial}
            defaultCommunity={
              collection.areas.find((a) => a.slug === community)?.id
            }
            accountUrl={paths.account}
            walksUrl={walks}
          />
        ) : (
          <>
            {!edit && walkRules && (
              <p className="paw-intro">
                Planning a dog walk with neighbors?{" "}
                <a
                  href={
                    paths.submit +
                    "?" +
                    new URLSearchParams({
                      kind: "walk",
                      ...(community ? { community } : {}),
                    })
                  }
                >
                  List a walk
                </a>
                .
              </p>
            )}
            <PetSubmissionForm
              communities={editCommunities}
              policy={collection.submission_policy}
              profiles={own.items.filter((p) => p.kind === "profile")}
              initial={initial}
              defaultCommunity={
                collection.areas.find((a) => a.slug === community)?.id
              }
              accountUrl={paths.account}
            />
          </>
        );
    } catch (error) {
      form = (
        <section className="paw-form">
          <h1>{walk ? "List a dog walk." : "Let’s meet your pet."}</h1>
          <LoadError error={error} retry={next} account={paths.account} />
        </section>
      );
    }
  return <Shell paths={paths}>{form}</Shell>;
}
export function PetStoryPage({
  resource,
  communities,
  signedIn,
  paths = publicationPetPaths,
  canonicalOrigin,
}: {
  resource: PetResource;
  communities: PetCommunity[];
  signedIn: boolean;
  paths?: PetPluginPaths;
  canonicalOrigin: string;
}) {
  const c = resource.content,
    photoUrl = (photo: string) => `/api/pets/${resource.id}/media/${photo}`,
    source = c.source && safePetLink(c.source.official_url),
    shelterRecord = resource.origin === "shelter_record",
    held = resource.listing?.custody === "shelter_hold",
    phone = shelterPhone(resource),
    credit = petCredit(resource);
  return (
    <Shell paths={paths}>
      <article
        className={`paw-story${c.category === "memorial" ? " paw-memorial" : ""}`}
      >
        <p className="paw-context">
          {petPlace(
            resource,
            communities.find((a) => a.id === resource.area_id)?.name || "",
          )}
        </p>
        <h1>{petHeadline(resource)}</h1>
        {resource.media.map((photo, index) => {
          // The copies ScaleMule Photos made, loaded straight from the CDN.
          const copies = petPhotoSources(photo);
          if (copies)
            return (
              <figure key={photo.id}>
                <picture>
                  {copies.webp && (
                    <source
                      type="image/webp"
                      srcSet={copies.webp}
                      sizes="(max-width: 850px) 100vw, 800px"
                    />
                  )}
                  <img
                    src={copies.src}
                    srcSet={copies.jpeg}
                    sizes="(max-width: 850px) 100vw, 800px"
                    alt={photo.caption || c.name}
                    width={copies.width}
                    height={copies.height}
                    loading={index ? "lazy" : "eager"}
                  />
                </picture>
                <figcaption>{photo.attribution}</figcaption>
              </figure>
            );
          return (
            <figure key={photo.id}>
              <picture>
                <source
                  type="image/webp"
                  srcSet={`${photoUrl(photo.id)}?width=640&format=webp 640w, ${photoUrl(photo.id)}?width=1280&format=webp 1280w`}
                  sizes="(max-width: 850px) 100vw, 800px"
                />
                <img
                  src={`${photoUrl(photo.id)}?width=1280&format=jpeg`}
                  alt={photo.caption || c.name}
                  width={1200}
                  height={900}
                  loading={index ? "lazy" : "eager"}
                />
              </picture>
              <figcaption>{photo.attribution}</figcaption>
            </figure>
          );
        })}
        {c.event && isNeighborWalk(resource) && (
          <p className="paw-source">
            <time dateTime={c.event.starts_at}>
              {new Date(c.event.starts_at).toLocaleString("en-US", {
                timeZone: "America/Los_Angeles",
                dateStyle: "full",
                timeStyle: "short",
              })}
            </time>{" "}
            · Pacific time
            <br />
            Meet at {c.meeting_place!.trim()}. About{" "}
            {Math.max(
              1,
              Math.round(
                (Date.parse(c.event.ends_at) - Date.parse(c.event.starts_at)) /
                  60000,
              ),
            )}{" "}
            minutes. Organized by a neighbor, free to join.
          </p>
        )}
        <p>{c.story}</p>
        {isNeighborWalk(resource) && (
          <aside className="paw-safety">
            <p>{PET_SAFETY.walks}</p>
          </aside>
        )}
        {c.personality && <p>{c.personality}</p>}
        {c.activities.length > 0 && (
          <p>Favorite things: {c.activities.join(", ")}.</p>
        )}
        {credit && <p className="paw-credit">{credit}</p>}
        {["lost", "found"].includes(resource.kind) && (
          <aside className="paw-safety">
            <p>
              {resource.reunited_at
                ? "Reported reunited."
                : held
                  ? "A shelter’s record of a stray it is holding."
                  : shelterRecord
                    ? "A notice a person posted on a public lost-and-found board."
                    : "A community report."}
            </p>
            <p>{PET_SAFETY.recovery}</p>
            {held ? (
              <p>
                If this is your pet, contact {resource.listing?.shelter}
                {phone && (
                  <>
                    {" "}
                    at <a href={phone.href}>{phone.text}</a>
                  </>
                )}{" "}
                soon: shelters hold strays for only a few days.
              </p>
            ) : shelterRecord ? (
              <p>
                To reach the person who posted it, open the notice on the board
                below. Bay Area Paw does not pass messages on.
              </p>
            ) : (
              <p>
                Private recovery contact is not available yet. Do not post
                contact details in public.
              </p>
            )}
          </aside>
        )}
        {source && (
          <a href={source} rel="noopener noreferrer">
            Visit {c.source!.organization} for current information
          </a>
        )}
        <p>
          <a href={canonicalOrigin + "/pets/" + resource.id}>
            Permanent link to this story
          </a>
        </p>
        <PetResourceActions
          resource={resource}
          signedIn={signedIn}
          accountUrl={paths.account}
        />
        {isNeighborWalk(resource) ? (
          <a href={paths.browse + "/walks"}>More walks</a>
        ) : (
          <a href={paths.home}>More community pets</a>
        )}
      </article>
    </Shell>
  );
}
export const petBrowseLabels: Record<string, string> = {
  neighbors: "Friends around the corner",
  profile: "Meet our pets",
  photo: "The community photo board",
  lost_found: "Let’s help them get home.",
  celebration: "Little milestones. Lasting memories.",
  adoption: "A new chapter starts with hello.",
  event: "Good things to get together for.",
  walks: "Fresh air. Familiar faces.",
};
export async function PetBrowsePage({
  scope,
  kind,
  query,
  paths = publicationPetPaths,
}: {
  scope: PetScope;
  kind: string;
  query: Record<string, string | undefined>;
  paths?: PetPluginPaths;
}) {
  let body: React.ReactNode;
  try {
    const collection = await petCollectionRequest<Collection>(scope),
      chosen = resolvePetCommunity(collection.areas, query.community);
    const walks = kind === "walks";
    // Walks are the calendar's walk events that have not started yet.
    const filter = new URLSearchParams(
      walks
        ? {
            kind: "event",
            event_type: "walk",
            starts_after: new Date().toISOString(),
          }
        : { kind },
    );
    if (chosen) filter.set("area_id", chosen.id);
    for (const key of walks ? ["after"] : ["after", "species", "category"])
      if (query[key]) filter.set(key, query[key]!);
    const result = await petCollectionRequest<{
      items: PetResource[];
      next_cursor: string | null;
    }>(scope, "/pets?" + filter);
    // The soonest walk first; the store lists a page newest-listed first.
    if (walks)
      result.items.sort((a, b) =>
        (a.content.event?.starts_at || "").localeCompare(
          b.content.event?.starts_at || "",
        ),
      );
    const Card =
      kind === "lost_found"
        ? LostPetNotice
        : kind === "celebration"
          ? PetCelebrationCard
          : kind === "adoption"
            ? AdoptionListingCard
            : kind === "event" || walks
              ? PetEventCard
              : PetProfileCard;
    const next = new URLSearchParams(
      Object.entries(query).filter(
        (e): e is [string, string] => typeof e[1] === "string",
      ),
    );
    if (result.next_cursor) next.set("after", result.next_cursor);
    body = (
      <>
        <form className="paw-filters" method="get">
          <label>
            Community
            <select name="community" defaultValue={chosen?.slug || ""}>
              <option value="">All local communities</option>
              {collection.areas.map((a) => (
                <option key={a.id} value={a.slug}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          {!walks && (
            <label>
              Species
              <input
                name="species"
                maxLength={50}
                defaultValue={query.species}
              />
            </label>
          )}
          <button>{walks ? "Find walks" : "Browse"}</button>
        </form>
        {walks && collection.config?.neighbor_walks && (
          <p>
            <a
              className="paw-button"
              href={
                paths.submit +
                "?" +
                new URLSearchParams({
                  kind: "walk",
                  ...(chosen ? { community: chosen.slug } : {}),
                })
              }
            >
              List a walk
            </a>
          </p>
        )}
        {result.items.length ? (
          <div className="paw-gallery">
            {result.items.map((r) => (
              <Card
                key={r.id}
                {...(kind === "lost_found" ? { safety: false } : {})}
                resource={r}
                community={
                  collection.areas.find((a) => a.id === r.area_id)?.name ||
                  "Our community"
                }
                href={paths.resource + "/" + r.id}
                mediaUrl={(id, media) => `/api/pets/${id}/media/${media}`}
              />
            ))}
          </div>
        ) : (
          <p className="paw-empty">
            {walks
              ? (chosen
                  ? `No walks are listed in ${chosen.name} yet.`
                  : "No walks are listed yet.") +
                (collection.config?.neighbor_walks
                  ? " Yours could be the first."
                  : "")
              : "No reviewed public contributions match these filters."}
          </p>
        )}
        {kind === "lost_found" && result.items.length > 0 && (
          <p className="paw-safety">{PET_SAFETY.recovery}</p>
        )}
        {walks && <p className="paw-safety">{PET_SAFETY.walks}</p>}
        {result.next_cursor && (
          <a className="paw-button" href={"?" + next}>
            Next page
          </a>
        )}
      </>
    );
  } catch {
    body = (
      <p role="status">
        The community board is temporarily unavailable. Please try again
        shortly.
      </p>
    );
  }
  return (
    <Shell paths={paths}>
      <section className="paw-section">
        <h1>{petBrowseLabels[kind] || "Community pets"}</h1>
        {body}
      </section>
    </Shell>
  );
}
