## 0.0.159

- **A neighbor can list a dog walk.** `PetWalkForm` (in `pets-forms`) takes a town, a public place to meet, a day and time, a length and a few words, and sends it for editorial review as an event of type `walk` with `content.meeting_place` and no organization. It needs ScaleMule Knowledge with neighbor walks (scalemule-knowledge #114); before that the store refuses it.
- Walks are a setting of the pet community (`config.neighbor_walks` on the public collection, with its own `longest_hours` and `days_ahead`). Where it is unset, the pages show the walks that are listed and offer no form; where it is set, the form follows its limits.
- `PetSubmitPage` takes `kind`: `kind="walk"` opens the walk form, and editing a listed walk opens it too. The general form links to it.
- `PetBrowsePage` has a `walks` list (`petBrowseLabels.walks`): the calendar's walk events that have not started, soonest first, with "List a walk". A host that routes `browse/<kind>` from `petBrowseLabels` serves `/pets/browse/walks` with no other change.
- `PetEventCard` and `PetStoryPage` show a neighbor's walk with its time, its place, its length and the walk safety note, and no organization line. An event's page heading is now its name, without "Meet".
- `isNeighborWalk`, `walkPlaceProblem`, `walkWordsProblem`, `walkName`, `WALK_LENGTHS`, `WALK_PLACE_MAX`, `WALK_DAYS_AHEAD`, `WALK_LONGEST_HOURS` and the `NeighborWalkRules` type in `pets`; `PetContent.meeting_place`. `PetWalkWhen` in `pets-view` shows when and where a walk meets, for a host with its own story page.
- The place and the description follow the store's rule (kept in step with scalemule-knowledge `community_maps/pets/model.rs`): a public place by name, and no phone number, link, mailbox or handle in either.
- When the pet store refuses a field, the form shows the store's own sentence about it instead of "We couldn’t complete that request". Only that part of the answer is passed on.
- Still to do before a wider cut: "I'm going" with a head count, a reminder before the walk, and a map of walks.

## 0.0.156

- Photo ads show their photograph undimmed, with no copy over it: above the copy in a narrow column or on a phone, beside it from 601 px. One 3:2 picture now works in every format. With a logo, the brand is one compact row: the mark, the name and a line under it. Photo mode only; typographic and artwork ads keep their layout. No change to markup or props.
- `adReaderDevice(userAgent)` names the reader's device class (`iphone`, `ipad`, `mac`, `android`, `windows`, `other`), and a plan request may carry it as `reader.device`, so a campaign for an iPhone app reaches only Apple devices. Send it only with a plan made for one reader, never in a page description many readers share. The browser's name itself is never sent.

## 0.0.155

- Ad clicks are tied to a showing. When `AdsMetrics` first shows a unit it makes one random identifier for that page view and reports it in `ad_impression` and `ad_viewed` as `showing_id`. It writes the identifier into the unit's counted `/go/` links as `v` only when a real input event lands on the unit (a mouse press, a click by pointer, touch or keyboard, a middle click, a context menu or a long press) and takes it out a minute later, so a link a program copies from the page names no showing. `createAdClickHandler` passes the showing and the fetch metadata of the reader's request (`navigation`) to `POST /v1/ads/clicks`. The ad service then counts one click per showing, whenever its reader clicks, and ignores a requested or replayed address. Checked in Chrome and WebKit. Nothing is stored on the device. A site must allow the `showing_id` event property in its own analytics schema, or its clicks stay on the older 30-minute rule. A click a browser extension makes with a synthetic event names no showing. No change to markup, props or routes.

## 0.0.154

- Publications can pass an optional `inquiryLink` to `AdSlot`, `AdUnit` or `AdControls`. It appears in the disclosure bar and About panel, separate from the advertiser’s click links. Existing placements keep their current markup by default. The publisher supplies the link and decides which deliveries qualify.

## 0.0.153

- Pet cards and pet story pages load a photo from the copies ScaleMule Photos made of it, straight from the public CDN, when the card carries them (`media[].url`, `thumb_url`, `renditions.gallery`): `srcset` lists every size Photos made, in WebP and JPEG, with the real width and height. New `petPhotoSources(photo)` and types `PetPhotoCopy`, `PetPhotoSources`. Only `https://cdn-public.scalemule.com/…/anonymous/photos/…` addresses are used; no address is built or guessed. A card without copies (an older record whose copies are still being made) is shown through the site's own photo route as before, so no site change is needed to upgrade. For a share image, pass `petPhotoSources(resource.media[0])?.src` to `petProfileMetadata`.

## 0.0.152

- Current ScaleMule packages inside this one: `@scalemule/sdk` 0.0.87 (was 0.0.83), `@scalemule/react` 0.0.30 (was 0.0.29, also the optional peer), `@scalemule/compliance` 0.0.9 (was 0.0.8). These are exact pins, so every site on 0.0.151 carried the older copies next to its own. SDK 0.0.87 keeps one anonymous visitor id per browser. No API change in this package.

## 0.0.151

- `JobsBoard` and `JobArticle` take an optional `postBand`: the band for employers at the foot of the board and of a job. Omitted, they show their own "Hiring near …? Post a job" band as before; a paper whose jobs run with a partner (JobSupa) passes the partner's band so the page has one; `null` shows none.

## 0.0.150

- Add **Larkspur News** (`larkspurnews.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.149

- Add **Mill Valley Weekly** (`millvalleyweekly.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.148

- Add **Sausalito Weekly** (`sausalitoweekly.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.147

- Add **Oakland Voice** (`oaklandvoice.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.146

- Add **Berkeley Chronicle** (`berkeleychronicle.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.145

- Add **Morgan Hill Post** (`morganhillpost.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.144

- Add **Atherton News** (`athertonnews.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.143

- Add **Fresno Gate** (`fresnogate.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.142

- Add **Menlo Park Wire** (`menloparkwire.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.141

- Add **Sunnyvale Tribune** (`sunnyvaletribune.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.140

- Add **Redwood City Post** (`redwoodcitypost.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.139

- Add **Palo Alto Wire** (`paloaltowire.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.138

- Add **Mountain View Tribune** (`mountainviewtribune.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.137

- Add **Fremont Daily** (`fremontdaily.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.136

- Add **Alameda Weekly** (`alamedaweekly.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.135

- Add **Moraga Weekly** (`moragaweekly.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.134

- Add **Blackhawk Weekly** (`blackhawkweekly.com`) to the Bay Area News Network publication directory, proximity menus, hostname checks, and reader handoff helpers.

## 0.0.133

- `@scalemule/news-publication/reader-alerts`: `ReaderAlerts` (a quiet bell in a story that becomes an invitation after three stories of one section, a line after a newsletter sign-up, and the account page's link to alert settings) and `ReaderAlertsMark` (layout; remembers that a reader has alerts and passes it to sister papers as a URL fragment). Papers never ask the browser for notification permission: the network's alerts page does, after the reader presses "Turn on". Import `reader-alerts.css`. The functional cookie list names the new local storage entry.

## 0.0.132

- The newsletter bar's Google and Apple buttons read "Sign up with Google" and "Sign up with Apple" (were "Subscribe with Google" and "Continue with Apple"). Apple permits only Sign in, Sign up or Continue on its button. `NewsletterBarLabels` gains an optional `appleButton`; sites that override `googleButton` keep their own text.

## 0.0.125

- Requires `@scalemule/react` 0.0.29 (peer, dev and dependency pins). `PublicationCommunityMapPage` passes the atlas config through unchanged, so a publication's `places` and `focusPlace` reach the city guide: a "Neighborhoods" row, neighborhood labels on the map, and a map that opens centred on the focused neighborhood. Pages without `places` are unchanged.

## 0.0.124

- Shorten multi-label ATS tenant subdomains (`*.wd<N>.myworkdayjobs.com`, `job-boards.greenhouse.io`, `jobs.ashbyhq.com`, `jobs.lever.co`, `careers.*`) on the primary Apply button (`applyButtonHost`) and harden `.np-jobs a.apply`, `.np-jobs .button`, `.np-jobs .search button`, and `.np-market .primary/.secondary` button box-sizing and wrapping so long hostnames never overflow or clip on the job page.
- Normalize Workday ERP legal-entity prefixes on `employer` (`100 Salesforce, Inc.`, `10 Peet's Coffee Inc.`, `2100 NVIDIA USA`, `00104 Equinix LLC`, `0061 Chevron...`, `ADUS-Adobe Inc.`) and composite Workday/ATS localities (`Illinois - Chicago Metro - Remote`, `California - San Francisco`, `USA, CA, Pleasanton`, `US, CA, Santa Clara`, `SAN JOSE 08`) in `parseJob`.

## 0.0.123

- Depends on `@scalemule/sdk` 0.0.83 (was 0.0.80). No API or rendering changes.

## 0.0.120

- Read the facts the jobs API now states as fields. `PublicJob` types `origin`, `employer_name`, `locality`, `region`, `apply_url`, `source_host` and `source_checked_at`; `parseJob` uses a filled field in place of the matching line in the posting's text and falls back to the text when the field is empty. Postings whose fields are empty (every posting today) read and render exactly as in 0.0.119. `apply_url` passes the same check as an address read from text: web addresses only, opened over https.
- Sourced postings (`origin: "sourced"`): the text is the description as fetched, so it is not searched for facts and no line is taken out of it. The town is the stated `locality` or none; the headline and the description never stand in for it. The job page shows one line under the apply note saying where the listing was read and when it was last checked ("Listed on edjoin.org · checked Nov 17").
- `jobBodyBlocks(paragraphs, { markdown: true })` reads a fetched Markdown description: paragraphs, `#` and underlined headings, a bold-only line as a heading, bullet and numbered lists, bold text and https links (`rich` on a block; `text` and `items` stay plain words). `JobView` gains `region`, `origin`, `sourceHost` and `sourceCheckedAt`; `jobSourceLine` is exported. Without the option the lines are read as before.
- Not included: tables (a row becomes one line of its cells), nested and numbered list structure (shown as one flat bullet list), italics, pictures and raw HTML in a description. A sourced posting's pay comes from the typed salary fields only, and its sector and department are not read. Papers with their own job code (Lazy Tensor's board) need their own change to read the fields.

## 0.0.119

- Rebuild the jobs board and job page (`JobsBoard`, `JobArticle`): openings grouped by profession, employer or pay; pay shown on every row; town, schedule and pay filters as plain links; a real Apply button naming the destination site; phone apply bar; long descriptions keep their sub-headings and bullet lists. No client JavaScript.
- Add job reading rules, exported from the package root (`parseJob`, `classifyProfession`, `groupJobs`, `filterJobs`, `jobFacets`, `jobsBoardState`, `jobsBoardHref`, `relatedJobs`, `jobBodyBlocks`, `jobDescription`). Facts are read from the posting's typed salary fields and its text; a field the posting does not state stays empty, and a labelled line that cannot be understood stays in the text as written.
- `jobPostingBody` now writes the employer, town and apply email into the public posting as labelled lines, so a job posted through the paper's form shows who is hiring, where, and an Apply button. The form says the apply email is shown on the listing. Jobs posted before this release are unchanged.
- `PublicJob` types the salary, expiry and employer fields the jobs API already returns. `JobsBoard` and `JobArticle` accept the old props; `state`, `classifieds`, `related`, `region`, `paper` and `category` are optional. A page that does not pass `state` from its address will show view and filter links that do nothing.
- Not included: job alerts, paid placements and JobPosting structured data. Town and profession are read from text until the jobs API carries them as fields; this patch does not correct listings whose stored town is wrong.

## 0.0.115

- Add `submit --wait` and read-only `status --wait`: follow one durable submission under a shared 60-second default deadline and verify the exact published revision against the public snapshot and rendered article. Report holds, superseded revisions and unfinished verification with exit 2 and a resume command. Server processing can continue after the CLI deadline.
- Persist a private submission checkpoint before intake; bind retries to the manifest and file bytes, and poll accepted work without uploading it again. Reviewer invitations retain a separate checkpoint and are restricted to draft/review intent.
- Separate public API-key reads from member/admin editorial authorization. Admin publishers can resolve article URLs with their publication API key and scoped application context. Edit verification now compares the snapshot with the saved document and shares the command's deadline.
- Keep all review, scan, rights and server-readiness gates. New-article production latency, optional media readiness and infrastructure repairs remain outside any guaranteed one-minute service level; validate with real changed submissions, not no-op replays.

## 0.0.114

- Align the edit deadline with the CLI’s bounded 30-second API budget to avoid interrupting ordinary production writes at 10 seconds. Operations still return immediately on completion; checkpoints and explicit timeout overrides remain supported.

- Use the committed release receipt to avoid fetching all article history again after publication. Older servers retain read-back verification; uncertain releases reconcile once without issuing a second release. Exact revision, permanent identity and published content checks remain in place.
- Include per-request stage timings in successful edit results without logging URLs, article content or credentials. This is not a claim that production publishing meets a 2–3 second target.

## 0.0.113

- Add `photo_placements` to the standard checkpointed article edit command for existing selected photographs, retaining the hero and exact revision gates. Verify released figures, captions and body order on the rendered page.

- Type managed inline uploads with an explicit one-based `after_block` body position. The server resolves the uploaded file ID into the immutable revision; callers do not invent asset IDs or public URLs.
- Expose inline directive and upload-position capabilities. Discover these on the running publication before using them. This patch does not deploy the Blog backend or change existing article content.

## 0.0.112

- Replace browser confirmations for publication, review-policy changes, reviewer designation and response discard with a shared accessible in-page dialog. Actions have explicit labels; Cancel and Escape preserve the current state, and focus returns to the invoking control.
- Export the dialog hook and stylesheet for publication and network-admin access management. Consumers must adopt the package and stylesheet; this release alone does not update deployed websites. Existing server grants and exact-revision gates remain authoritative.

## 0.0.107

- Preserve configured local OAuth API callback paths through authorization and code exchange. Reader return destinations still reject API routes; invalid callback configuration fails closed.
- Publication staff workflows still require deployed publication ACL and invitation APIs; this SDK patch alone does not provide a network administration UI.

## 0.0.105

- Community Maps proxy failures are no longer silent. Every failed write and server error logs one structured line (`community_maps_proxy_error`) with the route, status, upstream status and code, the real exception, the byte count, the file type and the duration. Reader content, contact details, coordinates and keys are never logged.
- Error responses carry `retryable` and a `reference` (`cm_…`). The reader's form shows the reference and resends retryable failures automatically.
- Server errors, and reports sent by readers' browsers to the new `POST /collections/{slug}/diagnostics` route (fields allow-listed and bounded), are forwarded to Knowledge (`…/community-maps/collections/{slug}/diagnostics`). Knowledge keeps them durably and alerts the guide's editors.
- An upload body cut off mid-transfer now returns 400 "The upload was interrupted… send it again" (retryable) instead of a generic 503.
- Requires `@scalemule/react` 0.0.28.

## 0.0.102

- Add Neighbor & Local Business Nominations (`neighbors`, `./neighbors`, `./neighbors-forms`): readers can nominate a neighbor, local business or community group for positive community stories (awards & milestones, fascinating neighbors, behind-the-counter local business stories, quiet community impact), follow their town's Neighbors feed (`NeighborFollowBar`, `NeighborsBoard`, `NeighborNominationDetail`, `NeighborSpotlightCallout`), flag or request removal of posts (`NeighborFlagForm`, `prepareNeighborFlag`, `applyNeighborModeration`), and editors can promote nominations into newsroom article drafts (`nominationToArticleDraft`).
- Enforce strict no-links screening (`containsDisallowedLink`, `screenNeighborText`) across every submission field and report note, and require explicit submitter agreement to `NEIGHBOR_REMOVAL_TERMS` before any nomination is accepted.

## 0.0.99

- Advertiser brand kits (ADR-2026-10-29 revision 9): every unit is drawn in the advertiser's own surface, ink and accent with a display-serif wordmark, an eyebrow, a context line and a separately signed secondary link (`/go/{id}?…&direct=1`, verified by the property without asking the service). Colors are inline on the unit root and written explicitly on every text element at three-class specificity, so a publication stylesheet or theme can no longer recolor an advertisement (the gallery check now proves this against hostile paper rules, the dark theme and 200% text in Chromium and WebKit). The layouts follow the original NapSite promotion: three-column band, stacked column and in-story card, light footer variant.
- Two creative modes beside the typographic one, selected by `content.mode`: `photo` (a brand photograph fills the unit with a focal point; copy beside it on a wide band, on a scrim elsewhere; wide and tall photographs for band and column) and `artwork` (finished art per format at the exact box, mobile variants, an optional 44 px CTA strip; a wrong size drops that entry, a format without art falls back to photo, then typographic). The shared schema, `normalizeAdPlan` and the service fixtures carry the new fields; a malformed brand kit falls back to the default palette and never costs the delivery.
- Still deferred before the next minor: the service and admin sides of the brand kit, real brand photographs through the Photo pipeline, and the owner's visual acceptance of live creatives.

## 0.0.98

- ScaleMule Ads slots (ADR-2026-10-29): the page-plan contract and format catalog (`ads`), the three-valued measurement tier (`measurementTier`), the server-only `getAdPlan` (one plan per React request, 150 ms timeout, empty plan on any failure), `<AdSlot>` rendering six formats as structured content behind `/go/{delivery}` with "About this ad", a no-JavaScript "Report this ad" form and "Hide on this page", `ads.css`, `<AdsMetrics>` (`ad_impression`, `ad_viewed`), and the property click and report route handlers. Plans are deep-validated against `contracts/ad-plan.schema.json` (invalid deliveries drop into `empty`, never throw); the fallback destination is signed into `/go` links by the property server and verified on click; impressions carry `measurable`; the report proxy acknowledges only accepted reports. Nothing serves yet: the `scalemule-ads` service, the attribution click path and the paper cut-over are separate rollout gates, and the rendered gallery still needs its visual review.

## 0.0.92

- A click-driven network handoff ignores the old five-minute negative-cache cookie. A reader who signed in on another paper can retry the destination immediately; explicit sign-out still suppresses automatic re-entry there. Wider site activation and signed-in browser acceptance remain rollout gates.

## 0.0.91

- Bind an existing-account link challenge to a signed, host-only, 10-minute cookie set by this paper's validated Ledvery callback. A challenge ID attached to a link or submitted without the matching browser cookie cannot send a password to Auth or attach an identity. Clear the cookie after success and sign-out; inactive clients reject linking.
- Publication PRs, client activation, an independent review and signed-in browser acceptance remain rollout gates.

## 0.0.90

- Build fixed click-driven handoff URLs for all 12 registered publication origins. Site handoff switches remain off until every destination route is deployed and its client is safely activated.

## 0.0.89

- Ordinary reader sign-in now omits the OIDC `prompt` parameter so Ledvery can reuse an existing session or show its sign-in screen in one trip. Only an explicit account-switch request asks for `select_account`; click-driven network handoff keeps `prompt=none`.
- Validate the returned Ledvery authorization URL's issuer, callback, client ID, state, nonce, code flow, PKCE method and prompt, rejecting duplicate security parameters. Provide a fixed handoff destination for the two initial canaries and ignore identity or redirect parameters appended to its link. Other publications still need their reader-SSO route rollout and browser acceptance.

## 0.0.88

- Retire automatic reader SSO navigation. `ReaderSsoBoot` remains as a no-op compatibility export; rendered publication pages no longer redirect to Ledvery after load, including when a local session is stale or needs an SSO upgrade. Explicit sign-in and server-side OIDC completion remain available. Click-initiated network handoff and FedCM require separate implementation and browser acceptance.

## 0.0.87

- Reader SSO linking onto an **unconfirmed** reader account asks for a 6-digit code emailed to that account (platform ADR-2026-10-21 D2.3). The challenge token is kept in a new HttpOnly cookie (`<prefix>-link-code`), and the reader types the code in the existing code field. Paper routes and forms need no changes beyond the version bump.

## 0.0.86

- Preserve exact revision and content checks while accepting Rust’s equivalent compact/hyphenated UUID serialization for existing media identities. Resumable edits no longer report a false conflict for legacy contributions. Changed media, captions and prose still stop release; required human approvals remain enforced.

## 0.0.81

- Add one checkpointed `edit` command and `editArticle` client for prose, excerpt, cards and citations in the existing immutable revision API. Preserve omitted fields/media, reconcile lost acknowledgements, reject concurrent edits, and keep explicit onboarding/review/release gates.
- Verify rendered prose and actual card components after an explicit release; expose pending visibility and review holds without claiming completion. Default deadline is 10 seconds. This does not replace canonical entity management, photo/media intake, human review, publication adapter rollout or TTS capacity work.

## 0.0.80

- Add one resumable local-file article photo operation and `replace-photo --url`: normal managed upload, privacy/scan, measured publication renditions, version-fenced attachment and public HTML verification. Persist a private checkpoint, stop at a bounded deadline, reconcile lost acknowledgements and avoid new uploads/writes on completed replay.
- Read editorial source without optional Audio latency. Preserve text/audio and reject concurrent edits. Collaboration-managed stories retain their existing revision/review release gates; photo sourcing, distributed operation receipts and a universal processing SLA remain outside this convenience lane.

## 0.0.79

- Preserve the typing guard when a reader writes inside the newsroom widget’s nested Shadow DOM. The silent check follows the focused control rather than treating its host as an idle page.
- Email ownership/recovery and real Safari/iOS acceptance still gate the wider rollout.

## 0.0.78

- Start silent reader recognition after usable DOM and an idle delay, so slow page assets cannot postpone SSO indefinitely. Resume eligible hidden/prerendered pages on activation; recheck typing, bot, session and negative-cache guards before the single attempt.
- Wider rollout, controlled email verification and real Safari/iOS acceptance remain separate gates.

## 0.0.77

- Revalidate reader greetings after logout, account changes and focus, with bounded requests and stale-response protection. Background checks preserve the session idle limit.
- Cross-publication browser acceptance, email ownership proof and wider rollout remain release gates.

## 0.0.76

- Add `replacePublishedCover` and the `scalemule-article` executable for inspecting an article and changing a legacy published cover from an already ready public Photo asset. Read measured hero/social manifests; require rights, provenance and an explicit article version; never republish text, restart narration or overwrite a conflict.
- New photograph sourcing/upload/scan, collaboration revision approval and website cache visibility remain separate phases. This patch does not claim a measured end-to-end photo replacement SLA or complete publication-adapter rollout.

## 0.0.75

- Expose approver-authorized priority for an existing pending/queued narration intent. Discover `prioritized_narration_processing` first; expediting never resets job identity, attempts, leases, due times or replay age, and does not raise provider concurrency or budgets.
- Audio generation capacity and all-publication adapter rollout remain separate acceptance work.

## 0.0.74

- Renew existing Ledvery reader sessions once to bind cross-app logout, retiring the old credential before replacing it.
- Preserve the current account during silent conflicts and remember an explicit keep choice only for its validated session.
- Bound names on Unicode code points. Browser acceptance and passwordless ownership proof remain separate rollout work.

## 0.0.73

- Expose explicit legacy article onboarding through the existing approver-authorized collaboration enable API. Reads never silently enroll articles; callers choose review policy and resolve missing managed media identities first. Existing scheduled releases are cancelled by enrollment, as the server contract requires.
- Full legacy adoption and publication-adapter rollout remain explicit operational steps.

## 0.0.72

- Add an explicit narration-only profile reference to processing retries for legacy missing-preset holds. Keep article/editorial profiles immutable; the API validates the selected publication/language and refuses replacement of existing paid work.
- Expose profile versions and actual Audio/job references for diagnosis. Automatic generation latency and publication-adapter rollout remain separate acceptance work.

## 0.0.71

- Reader SSO through Ledvery (`reader-sso`, `reader-sso-client`; ADR-2026-10-19-ledvery-consumer-sso). Shared start/callback/link/switch/sign-out helpers with a byte-compatible flow cookie, Google and email (`upstream=scalemule_consumer`) sign-in, silent `prompt=none` checks with a 5-minute negative cache and a signed-out suppression cookie, account-switch precedence (an existing session is never replaced silently), LINK_REQUIRED account linking with password proof, Ledvery end-session on sign-out, and server-recorded `reader_signin_*` / `reader_sso_check` events.
- `ReaderSsoBoot` (top-level silent check after load and idle; skips bots, prerender, focused forms, private paths), `ReaderGreeting` (time-of-day greeting in the reader's time zone, client island, no-store), `LedveryButton` provider prop, `AccountLinkForm`, `AccountSwitchPrompt`.
- Silent checks never carry newsletter consent, whatever the flow cookie claims.

## 0.0.70

- Expose typed processing versions and media holds so clients can inspect and retry the exact server state. Add an explicit revision-bound private narration method for publication policies that require audio before release.
- Bound API requests to 30 seconds and asset transfers to 90 seconds without blind automatic retries. Submission/generation SLAs and full publication-adapter adoption remain separate rollout work.

## 0.0.69

- Keep server-authorized review text visible immediately, but defer private image requests until the browser cookie exchange succeeds. This prevents an early unauthorized image request from leaving review photographs unavailable.
- Respect a publication-supplied caption formatter for generated review visuals; do not automatically append internal production labels.
- The standard workflow still requires capability discovery and separate explicit editorial release; full publication-adapter rollout remains separate.

## 0.0.68

- Add the server/CLI `article-workflow` client for idempotent draft creation, revision-fenced edits, managed private photo intake, explicit media approval and processing status/retry. It resumes matching staged assets and stops on subsequent editorial changes.
- Share safe versioned article presentation definitions and support an authorized initial review snapshot, preserving exact invited revisions after publication.
- This patch requires capability discovery from the Blog workflow release. It does not provide an atomic article-and-binary transaction, arbitrary custom renderers or automatic editorial approval. Publication adapters must adopt the private bootstrap, stable identity route and layout renderer separately.

## 0.0.62

- ToyRound: shared community toy exchange (`toys`, `toys-view`, `toys-forms`, `toys-interactions`, `toys-plugin`, `toys-publication`, `toys-server`, `toys.css`) on the Knowledge `toy-exchange` collection kind. Free giveaways and direct swaps only; every listing is editor-reviewed; adult, email- and phone-verified members; atomic reservation; public-place daytime appointments in the place's timezone; private two-party threads with scam warnings; block, report, feedback, account deletion.
- `createPublicationToysHandler` proxies an explicit allowlist of exchange routes plus Auth phone OTP; `createToyCommunityHandler` remembers the chosen community on-device. Publications mount `/toys` natively with their existing reader cookie and API key; "Toy Swap" lives in More ▸ Local life.

## 0.0.54

- Broadsheet editorial in-article figure and caption typography: add dedicated broadsheet tokens for `<figure>`, `.article-figure`, and `<figcaption>` with 36px vertical breathing room, full clear boundaries, responsive image block rendering, and crisp 13px muted sans-serif caption styling.

## 0.0.53

- Redesign the native pet community as a Bay Area field guide: original vector artwork, self-hosted licensed type, mobile navigation, useful local shortcuts and an editorial spotlight invitation. Preserve the approved logo and publication color inheritance.
- Provide explicit retry and network reconnection actions on account/submission failures. Keep community selection attached to native contribution links and fetch independent homepage resources concurrently.
- Retain moderated publication, honest empty states, anonymous browsing, dark appearance and reduced-motion support. Secure recovery contact and community notification delivery remain deferred.

## 0.0.52

- Use the publisher-supplied Bay Area Paw dog/cat/heart icon in all shared pet pages. Preserve its geometry and expose logo ink/heart color tokens for publication themes and dark appearance.
- Secure recovery contact and community notification delivery remain deferred.

## 0.0.51

- Preserve the current home community when editing a pet from another publication; keep new contributions within host coverage.
- Secure recovery contact and community notification delivery remain deferred.

## 0.0.50

- Native server-rendered pet account, submission, browsing and story pages, sharing the host publication’s reader cookie and API key.
- Ledvery session resume through a top-level OIDC code flow; signed callback state, local sign-out suppression and the existing publication callback are supported without iframes or shared cross-domain cookies.
- Shared community preferences, local Newsroom links and an accessible mobile layout with original vector pet artwork.
- Shared ownership requires the collection’s verified OIDC policy and an accepted view; notification delivery and private recovery messaging remain deferred.


## 0.0.48 - 2026-10-13

- Broadsheet section layout: Break out single child sections and odd trailing sections across the full grid (`grid-column: 1 / -1`) with an asymmetric two-column spread (Lead story + supporting rail), eliminating huge empty right-side gaps on desktop.
- Canonical editorial section resolution: Added `resolveSection` normalizing section aliases and using content/tag heuristics to categorize unassigned stories into civic, health, business, events, schools, and community desks rather than dropping them into unrendered local buckets.

## 0.0.47 - 2026-10-13

- Add community sponsorship contracts, previews and reporting.

## 0.0.46 - 2026-10-13

- Add an opt-in local briefing composer over authorized publication records, with explicit preferences, civic priority, source attribution, freshness gates and correction-aware canonical revision selection.
- Keep the existing edition path unchanged. Server projection, persistent preferences, event lifecycle APIs, publication UI and BaseNews hosting remain subsequent work; this is not a deployed personalization service.

## 0.0.45

- Consume React 0.0.21 so ended community seasons retain contributor history without mounting capture, uploads or draft storage.
- Exercise the actual closed-season submission page and require collection-specific history URLs. Seasonal schedules remain publication configuration; no backend lifecycle changes are included.

## 0.0.43

- Consume React 0.0.20 so publication guides share the illustrated city/community renderer, source attribution and optional visitor access notes.
- Keep mobile submissions separate from map rendering and geography requests. Publisher-supplied geographic snapshots remain required.

## 0.0.42

- Use React 0.0.19 for compact photo-first submission forms, safer interrupted capture recovery and mobile guide refinements.
- Match contribution presentation to the illustrated guide and remove the duplicate submission action.
- Add regression coverage proving submission screens load private contribution history without mounting the map or fetching city geography, with and without an atlas.
- Keep explicit permission and moderation. Physical-device capture verification and browser-closed background transfers remain separate.

## 0.0.41

- Use reusable ScaleMule street capture: phone camera, multi-file queues, short video/voice, recovery and private submission history.
- Add origin-checked contributor history, private media and revision-checked update proxy routes.
- Inherit publication colors and default the city atlas community on direct submission links.
- Pin SDK 0.0.75 and React 0.0.18. Real-device camera testing remains separate; background uploads after closing the browser are not supported.
