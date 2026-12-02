# Ceylon Trail architecture

Last updated: 2026-12-02 (Asia/Colombo).

This document describes the implementation in the repository, including its limits. Development and maintenance rules are in [agent.md](agent.md).

## 1. System overview

Ceylon Trail is a Sri Lanka travel guide with destination browsing, map-based exploration, itinerary sketches, field notes, travel utilities, traveler accounts, and an administrator content studio.

The frontend is a static application hosted on GitHub Pages. It calls a separate Express API hosted on Vercel. Neon PostgreSQL is the durable source for published editorial content and accounts. GitHub Pages does not host the backend or connect directly to PostgreSQL.

```mermaid
flowchart TD
  Visitor["Traveler or administrator"] --> Frontend["React application · GitHub Pages"]
  Frontend --> API["Express API · Vercel"]
  API --> ORM["Prisma Client"]
  ORM --> Database["Neon PostgreSQL"]
  Frontend --> MapTiles["OpenStreetMap tiles"]
  Frontend --> TravelFeeds["Open-Meteo and Frankfurter"]
```

### Production addresses

| Surface | Address |
| --- | --- |
| Repository | https://github.com/Rajaka-jay/Ceylon-Trail |
| Public guide | https://rajaka-jay.github.io/Ceylon-Trail/ |
| Admin sign-in | https://rajaka-jay.github.io/Ceylon-Trail/#/admin/login |
| Admin dashboard | https://rajaka-jay.github.io/Ceylon-Trail/#/admin/dashboard |
| Public API base | https://ceylon-trail.vercel.app/api |
| API health | https://ceylon-trail.vercel.app/api/health |

The public production domain must be used by the frontend. Vercel branch and deployment URLs can redirect anonymous requests to Vercel SSO.

## 2. Technology and repository boundaries

| Layer | Implementation |
| --- | --- |
| Frontend | React 19, TypeScript, Vite 8, React Router 7, Lucide icons, CSS, Three.js, React Three Fiber, Drei and GSAP ScrollTrigger |
| Backend | Express 5, TypeScript, Node.js 24, Zod, bcryptjs, jsonwebtoken |
| Database access | Prisma 6.19.3; client and CLI versions pinned together |
| Database | Neon PostgreSQL; pooled application URL and direct migration URL |
| Frontend deployment | GitHub Actions, Node.js 22, GitHub Pages |
| Backend deployment | Vercel with `serendib-backend` as project root |

| Directory/file | Responsibility |
| --- | --- |
| `serendib-frontend/src/main.tsx` | CSS imports, HashRouter, content boundary, app mounting |
| `serendib-frontend/src/App.tsx` | Hash routes, scroll restoration and saved places |
| `serendib-frontend/src/home/` | Cinematic homepage, graphics quality, island atlas and journey chapters |
| `serendib-frontend/src/pages/` | Public pages and admin pages |
| `serendib-frontend/src/api/` | API address, auth/session helpers, destination requests |
| `serendib-frontend/src/data/` | Shared hydrated content bindings; some legacy/static reference data remains |
| `serendib-frontend/src/components/ContentBoundary.tsx` | Initial content loading and refresh |
| `serendib-frontend/src/components/TripRouteMap.tsx` | Interactive tile map and destination markers |
| `serendib-frontend/public/` | Static assets, logos, licensed destination WebPs and attribution |
| `serendib-backend/src/server.ts` | Express app, middleware, health and legacy destination endpoints |
| `serendib-backend/src/content.ts` | Shared public snapshot and admin content CRUD |
| `serendib-backend/src/auth.ts` | Traveler/admin authentication and role checks |
| `serendib-backend/src/db.ts` | Prisma Client instance |
| `serendib-backend/api/router.ts` | Vercel request adapter forwarding original `/api/...` paths |
| `serendib-backend/prisma/` | Schema and versioned SQL migrations |
| `serendib-backend/tests/content.test.cjs` | Local content API integration checks with a mocked database |

The historical `serendib` folder names and some variable names remain for compatibility; the public brand is Ceylon Trail.

## 3. Frontend routes

Hash routing preserves deep links on static GitHub Pages without a server-side route fallback.

| Hash path | Purpose |
| --- | --- |
| `/` | Eight landscapes, interactive island atlas, destination and experience discovery, journeys, field notes and planner |
| `/explore` | Destination search, filtering, sorting, and saved places controls |
| `/locations` | Full-page interactive map with category/search filters |
| `/experiences` | Experiences linked to destination IDs |
| `/travel-desk` | Weather, currency, travel preparation and route utilities |
| `/guides` | Field-note index |
| `/guides/:slug` | Article detail |
| `/destinations/:id` | Destination and detail sections |
| `/saved` | Account-synchronized shortlist with guest/device fallback |
| `/about` | Guide introduction and editorial story |
| `/login`, `/register`, `/account` | Traveler account UI |
| `/admin/login` | Separate administrator login |
| `/admin/dashboard` | Database overview and management navigation |
| `/admin/destinations` | Destination content editor |
| `/admin/content/:kind` | Categories, guides, experiences, journeys, settings, activity |
| `/admin` | Redirect to admin dashboard |

Legacy section hashes are handled in `App.tsx`. The homepage planner can also be opened through its query options, including `?planner=1` inside the hash route.

## 4. Published content loading

### Source of truth

Neon stores the catalog. `GET /api/content` returns destinations with categories and detail sections, categories, guides, experiences, journeys, and page settings. It uses `Cache-Control: no-store`.

`ContentBoundary` loads the snapshot before rendering public content. It updates live module bindings using:

- `setPlaces` in `data/travelPlaces.ts`;
- `setGuides` in `data/guides.ts`;
- `setSiteContent` in `data/siteContent.ts`.

The boundary compares serialized responses to the last snapshot and remounts public views only when content changes. Admin views retain their component identity to avoid discarding an active editing form. Admin editors fetch their own authorized record lists.

Refresh triggers are initial load, visible-tab polling every 30 seconds, window focus, hash navigation, and the `ceylon-content-updated` event after a successful editor mutation. Another visitor sees edits after their next refresh or polling cycle; this is not a WebSocket push system.

### Loading and failure behavior

The initial public view displays a loading state. A failed initial request displays a retry action. A later interruption can retain the last successfully loaded snapshot with a connection notice. An empty successful collection remains empty; the old built-in public catalog is not restored after deletions.

The homepage uses the hydrated destination snapshot directly. Explore, destination detail, saved-place, and admin overview helpers also use public destination endpoints where needed.

### Content consumers

| Stored data | Public consumers |
| --- | --- |
| Destination | Homepage, Explore, Locations/map, planner, saved places, destination detail |
| Category | Homepage interest cards, destination categorization, browse filters |
| Guide | Homepage field notes, guide index, article detail |
| Experience | Experiences page and destination-based route selections |
| Journey | Homepage journey cards and planner entry points |
| `settings/home` | Hero announcement/text/image/credit/caption and planner banner |
| `settings/about` | About title, introduction, and story paragraphs |

Other interface copy, some About values, travel-tool configurations, and several reference datasets remain authored in components. The CMS does not currently edit every label or every operational tool setting.

## 5. Database model

```mermaid
erDiagram
  Category ||--o{ Destination : categorizes
  Destination ||--o{ DestinationSection : contains
  SiteRecord {
    string id PK
    string kind
    string key
    json data
    int revision
  }
  ContentImport {
    string id PK
    datetime importedAt
  }
  AdminChange {
    int id PK
    string actor
    string kind
    string recordId
    string action
  }
```

### Relational tables

| Model | Main fields and rules |
| --- | --- |
| `Category` | Integer ID; unique name and slug; description, image URL, interest tag; timestamps |
| `Destination` | Integer ID; unique slug; name, location, short/SEO descriptions, image URL, category ID, tags, duration, best-for text, region, optional latitude/longitude; timestamps |
| `DestinationSection` | Heading, content, sort order, destination ID; deleted with its destination |
| `AdminUser` | Unique email, bcrypt password hash, admin role, timestamps |
| `User` | Separate traveler table with unique email, bcrypt password hash, timestamps |

Category deletion is restricted while destinations reference it. The new content API also checks experience references before deleting a destination. Experience destination IDs live in JSON, so that second rule is enforced by application code rather than a database foreign key.

### Editorial document tables

`SiteRecord` stores guides, experiences, journeys, and supported page settings. Its ID is a string, and `(kind, key)` is unique. The public representation flattens `data`, exposes the record key as its ID, and includes `revision` and update time. Guide IDs are converted to numbers when numeric.

| Kind | Document fields |
| --- | --- |
| `guides` | Title, slug, category label, reading time, excerpt, image, paragraph array |
| `experiences` | Title, category label, destination ID, location, duration, description, image |
| `journeys` | Title, duration text, route text, image, theme tag |
| `settings` | Page-specific string fields; core keys are `home` and `about` |

`ContentImport` records completed bootstrap versions. `AdminChange` records actor email, collection, record ID, create/update/delete action, and time. It stores change metadata, not a complete before/after history or automatic rollback copy.

### Initial import

`src/bootstrap-content.json` contains the previous public catalog: 12 destinations, 4 categories, 3 guides, 8 experiences, 3 journeys, and 2 page-settings records.

`src/seed-content.ts` imports it inside a transaction and writes `ContentImport` with ID `public-guide-v1`. Later runs return without reimporting. Existing records matched by slug/key are preserved, and destination IDs are retained for saved places and route references. The destination sequence is advanced after inserting explicit IDs.

Do not remove the import marker to restore examples: that could recreate content an admin intentionally deleted. The older `src/seed.ts` has different update behavior and is not the production content import.

## 6. API contract

Responses generally use `{ success, data?, message? }`. Authentication responses return the token and user separately. All paths below are relative to `/api`.

### Public/authentication routes

| Method | Path | Access and behavior |
| --- | --- | --- |
| GET | `/health` | Process health response; does not perform a database query |
| GET | `/content` | Public database content snapshot; no credentials or activity log |
| GET | `/categories` | Public category records |
| GET | `/destinations` | Public destinations with categories and sections |
| GET | `/destinations/:id` | Public destination detail |
| POST | `/auth/register` | Create a traveler account and issue a traveler token |
| POST | `/auth/user/login` | Traveler sign-in |
| GET | `/auth/me` | Traveler token required |
| POST | `/auth/login` | Administrator sign-in |
| GET | `/auth/admin/me` | Admin token required |

### Admin content routes

| Method | Path | Behavior |
| --- | --- | --- |
| GET | `/admin/content/:kind` | Authorized collection list |
| POST | `/admin/content/:kind` | Validate and create a published record |
| PUT | `/admin/content/:kind/:id` | Validate and update a published record |
| DELETE | `/admin/content/:kind/:id` | Delete subject to collection/reference rules |
| GET | `/admin/content/activity` | Latest 100 recorded admin content changes |

Writable kinds are `destinations`, `categories`, `guides`, `experiences`, `journeys`, and `settings`. `activity` is read-only. `requireAdmin` protects the entire `/admin/content` subtree.

Legacy administrator destination POST/PUT/DELETE routes under `/destinations` remain supported. The new studio uses `/admin/content/...`; legacy mutations do not currently emit `AdminChange` records.

### Mutation behavior

- Zod validates known collection fields. Destination validation includes category IDs, coordinate ranges, tags, descriptions, and structured sections.
- Image fields use HTTP(S) URLs. Input is rendered as text/React props, not unrestricted HTML.
- Destination/category writes use relational models; other collections use `SiteRecord.data`.
- Detail sections are replaced transactionally when editing a destination.
- Every new studio mutation writes an `AdminChange` entry in the same transaction.
- Edits to `SiteRecord` require the expected revision. A stale revision is rejected instead of overwriting newer data.
- Category renames also update matching category labels in experience documents.
- A category containing destinations cannot be deleted. A destination referenced by experiences cannot be deleted until those links are resolved.
- Core `home` and `about` settings are editable but cannot be deleted through the editor.
- Database name/slug uniqueness conflicts return a conflict response. Guide slugs inside JSON documents are not currently database-unique.

## 7. Authentication and authorization

Travelers and administrators use separate database tables and login endpoints. A traveler registration never grants admin access.

Passwords are hashed with bcrypt cost 12. JWTs contain user ID, email, and a role, are signed with backend-only `JWT_SECRET`, and expire after one day. Admin requests send `Authorization: Bearer <token>`.

The browser stores admin state under `adminToken`/`adminUser` and traveler state under `ceylon-trail-user-session`. Frontend `ProtectedRoute` checks for a token to control navigation. Backend `requireAdmin` verifies the signature and admin role; the frontend check is not a security boundary.

Production admin bootstrap uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` only when configured. It validates the email and a 12–128 character password, hashes the password, and creates a missing administrator. It does not reset existing passwords during redeployment. There are no usable hardcoded default admin credentials.

Current limits: tokens are in localStorage; there are no refresh tokens, reset-email flows, email verification, server-side session revocation, or database-backed traveler favorites. CORS currently permits all origins. These are actual implementation limits, not features already implemented.

## 8. Maps, planner, and browser-local state

The map uses OpenStreetMap tiles and custom React interaction logic for panning/zooming, category markers, selection, and route display. Stored coordinates are preferred; existing name/region coordinate fallbacks remain when coordinates are absent. Fallback placement is approximate.

The planner selects stored places using interests, visit length, pace, and pinned selections, then orders regions to form a draft itinerary. It does not perform road-network optimization, make bookings, or guarantee travel times. Explicit directions links open Google Maps.

| Local storage key | Purpose |
| --- | --- |
| `serendib-favorites` | Saved destination IDs |
| `ceylon-trail-plan` | Pinned route destination IDs |
| `ceylon-trail-prep-list` | Travel preparation checklist |
| `serendib-theme` | Theme preference |
| `ceylon-trail-user-session` | Traveler token and profile |
| `adminToken`, `adminUser` | Administrator session |

Only content and account credentials are currently persisted to Neon. Local lists do not synchronize between devices after login.

## 9. External integrations and assets

| Integration | Use |
| --- | --- |
| OpenStreetMap | Map raster tiles and attribution |
| Google Maps | Explicit external directions links |
| Open-Meteo | Browser-requested weather forecasts |
| Frankfurter | Browser-requested currency rates |
| Google Fonts | Typography stylesheets |
| Third-party photo hosts | Existing editorial images referenced by URL |
| Bundled static assets | Brand SVGs and Sigiriya hero WebP |

Weather and currency responses are external operational data, not editorial database records. Failures must retain clear loading/error states. No provider credentials are required for the current public weather/currency requests.

The hero photo is credited in the UI and `serendib-frontend/public/images/CREDITS.md`. Preserve attribution and license information when reusing it. Prefer locally bundled assets where licensing allows; externally hosted photographs can become unavailable.

## 10. Deployment and configuration

### Frontend

`.github/workflows/deploy-pages.yml` runs on matching pushes to `main` or manual dispatch. It checks out the repository, sets up Node.js 22, installs dependencies with `npm ci`, builds, uploads `serendib-frontend/dist`, and deploys to Pages.

The workflow currently sets `VITE_API_URL` directly to `https://ceylon-trail.vercel.app/api`. A repository variable does not override that line unless the workflow is changed. Some older configuration/help text still describes a repository variable and should be reconciled if setup instructions are revised.

`vite.config.ts` sets `/Ceylon-Trail/` as the base for GitHub Actions builds and `/` for local development. `HashRouter` handles application deep links.

### Backend

Vercel uses `serendib-backend` as the root. `vercel.json` installs with `npm ci` and runs:

1. `prisma generate`;
2. `npm run build`;
3. on Production, `prisma migrate deploy`;
4. `tsx src/seed-content.ts`;
5. `npm run seed:admin -- --if-configured`.

The `/api/:path*` rewrite forwards to `/api/router?__path=:path*`. `api/router.ts` reconstructs the original API request path before passing it to the Express app. This fixes nested auth/content routes that otherwise returned Vercel 404 responses. The older `[...path].ts` adapter remains in the repository.

The Express app listens on port 5000 in local development. Under Vercel it is exported as a function handler rather than starting a persistent listener.

### Environment variables

| Variable | Location | Purpose |
| --- | --- | --- |
| `VITE_API_URL` | Public frontend build | API base address ending in `/api` |
| `DATABASE_URL` | Backend secret | Neon pooled PostgreSQL connection |
| `DIRECT_URL` | Backend secret | Direct PostgreSQL connection for Prisma migrations |
| `JWT_SECRET` | Backend secret | JWT signing and verification |
| `ADMIN_EMAIL` | Optional backend bootstrap setting | Initial administrator identifier |
| `ADMIN_PASSWORD` | Optional backend secret | Initial administrator password; not a reset mechanism |
| `PORT` | Local backend | HTTP listener port; defaults to 5000 |
| `VERCEL`, `VERCEL_ENV` | Platform supplied | Serverless listener/build-environment behavior |

Never place database URLs, signing secrets, admin passwords, or bearer tokens in Vite variables, source control, architecture examples, or browser-visible configuration.

## 11. Validation and operations

### Local commands

```bash
cd serendib-backend
npm ci
npx prisma generate
npm run build
node --test tests/content.test.cjs
npm run dev
```

```bash
cd serendib-frontend
npm ci
npm run build
npm run dev
```

The frontend proxies `/api` to `http://localhost:5000` during development. Use the pinned backend Prisma version by running Prisma commands from the backend directory. Do not accidentally target production when applying development migrations.

### Validation boundaries

`tests/content.test.cjs` exercises Express routes using a mocked Prisma implementation. It checks authorization gates, create/read/update/delete behavior, public snapshot visibility, references, stale revisions, and activity metadata. It does not execute SQL migrations or prove database-level constraints against a real PostgreSQL server.

On 2026-12-01, backend/frontend builds passed, those local checks passed, both deployments succeeded, and the live snapshot returned 12 destinations, 4 categories, 3 guides, 8 experiences, 3 journeys, and 2 settings records. Published guide/map/article views were inspected. Production admin CRUD was not exercised using the owner's password in that verification pass.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| Public sign-in cannot reach service | Public production API URL; Vercel SSO redirect; nested API rewrite; CORS/network errors |
| Correct password produces a server error | Vercel runtime logs and whether `JWT_SECRET` was present before the deployment |
| Public content appears but admin is empty | Shared `/content`, `/destinations`, and `/categories` responses; deployed content import marker/migration; frontend build freshness |
| Admin save is rejected | Session validity, validation message, selected category/destination, duplicate slug, or stale document revision |
| Delete is refused | Referenced destinations/experiences or protected core settings |
| A saved change seems delayed | Reload/focus public tab or wait for the visible-tab 30-second refresh |
| Hero or article photo is missing | Image URL availability, content value, static base path, and source credit |
| Vercel install fails in Prisma | Pinned matching Prisma packages, correct root directory/Node version, clean dependency installation; avoid committing generated `node_modules` changes |

A health response only proves the API process handled that route. Check `/content` or another database-backed read to verify database availability.

### Migrations and recovery

Keep migrations additive where practical. Bootstrap is transaction-based and marker-guarded, so ordinary redeployment does not overwrite editorial edits. Do not reset production databases or remove import markers as a troubleshooting shortcut.

An application rollback does not roll back applied schema/data migrations. Check schema compatibility before reverting a deployment. The current activity log is not a backup or full content history; use appropriate Neon backup/restore capabilities and a deliberate recovery plan for data recovery.

## 12. Maintenance and next architectural work

Update this document whenever the implementation changes. Keep unimplemented work explicit:

- Extend the implemented private trip foundation with preparation UI synchronization, advanced constraints and route providers.
- Authentication hardening such as email verification, password recovery, revocation, rate limiting, and a reviewed session-storage approach.
- Consistent optimistic concurrency for relational records and unique guide slugs.
- Audit coverage for legacy mutation routes, or removal of those routes after compatibility review.
- Additional editorial control for fixed page copy/tool configurations if requested.
- Real PostgreSQL integration tests, production-safe smoke checks, and a staging database workflow.
- Removal of committed dependency directories and validation of clean lockfile-based builds.
- Reliable asset hosting and a maintained source/license inventory.


## 13. Persistent traveler foundation

Implemented 2026-12-01. New hash routes: `/trips`, `/trips/new`, `/trips/:id`. Existing routes, CMS, content import marker and hosting remain intact.

### Data ownership

`SavedPlace` uniquely joins User and Destination. `PreparationProgress` stores account checklist keys (API only; the current Travel Desk checklist remains browser-local). `Trip` belongs to User, has private visibility, an optimistic revision, timestamps and soft archival. Each Trip currently has one TripPreference and one Itinerary, containing ordered ItineraryDay records and timed ItineraryItem records. New IDs are UUID strings; Destination integer IDs are unchanged. Owner/deletedAt/updatedAt, saved-place uniqueness, day order and item/day indexes support bounded queries. Removing a destination clears itinerary references and removes its saved-place joins; removing a user cascades private data.

Migration: `20261201123000_trip_foundation`. It adds tables and relationships without rewriting existing content. Do not edit historical migrations after deployment.

### Private endpoints

All routes below use `requireTraveler`, owner-scoped queries and private/no-store responses. An administrator token does not grant traveler access.

| Method | API path | Behavior |
| --- | --- | --- |
| GET | `/api/me/saved-places` | Current account IDs |
| PUT / DELETE | `/api/me/saved-places/:id` | Save/remove destination |
| POST | `/api/me/saved-places/import` | Explicit guest favorite import |
| GET | `/api/me/preparation` | Account preparation keys |
| PUT / DELETE | `/api/me/preparation/:key` | Account preparation progress |
| GET / POST | `/api/trips` | List/create private trips |
| GET / PUT / DELETE | `/api/trips/:id` | Read, revision-checked edit, soft archive |
| PATCH | `/api/trips/:id/items/:itemId/lock` | Revision-checked lock/unlock |

Writes use Zod; trip mutations are transactional. Foreign-owner resources return 404. Revision conflicts return 409; overlapping/after-midnight schedules return 422. Creation accepts a client UUID for retry deduplication and optional validated device-draft days. The server preserves locked items' day/date/title/destination/type/time/duration. No private tables appear in `/api/content`.

### Planning and recovery

`tripPlanning.ts` contains calendar-date arithmetic, nearest-neighbor ordering, geographic transfer estimates, buffer generation and overlap validation. CMB is the explicit airport assumption; trips over two days include a departure buffer. Transfer times use distance with a road factor, average speed and allowance, not a road-network provider. Long transfers produce warnings. User edits do not automatically re-optimize the route. Opening hours, weather, actual flights, accessibility and train schedules still need review.

`api/savedPlaces.ts` keeps per-account caches and an offline mutation queue; sign-in never silently imports guest favorites. `domain/tripDrafts.ts` namespaces guest/account drafts. Guest draft import is explicit. The editor caches unsaved edits per identity and trip, retains stale revisions, supports JSON export and explicit account reload, and disables edits during saves. Device drafts are visibly unsynchronized. This is offline-friendly storage, not a complete offline/PWA implementation.

### Verification boundary

Backend domain/API checks cover dates, buffers, conflicts, ownership, JWT role separation, revisions, locking, saved places and archival. Frontend domain tests cover sync/retry and guest/account isolation. Optional PGlite tests apply the SQL migrations to an isolated PostgreSQL engine and check existing IDs/import markers, checks, uniqueness and cascades. These are separate from live Neon verification. Browser QA exercised guest creation/edit/save/reload, conflicts/map and mobile navigation at 320/390px. No new production traveler or admin write is claimed by these tests.

CORS now permits exact Pages/production origins and localhost development, plus optional comma-separated `CORS_ORIGINS`. JWT storage/expiration behavior remains the existing bearer-token architecture; password recovery, email verification, server revocation and rate limiting remain follow-up work.


## Full viewport planner · 2026-12-02

The homepage planner is now PlannerWorkspace: fixed 100dvh shell, stationary map, separately scrollable preferences and itinerary, mobile Overview/Map/Itinerary navigation, body scroll lock, Escape/focus trap and browser fullscreen fallback. Reuses TripRouteMap with controlled selection, Lucide category markers and dashed sequence lines (not road routing). Day filters affect both map/list; add/remove/reorder and saved hearts work. Device sketch export/save and handoff to existing private trip creation remain. No backend or dependency changes. Costs, weather, sharing, optimization and activity locking remain in later/private-editor flows; the workspace does not invent them.


## CMS nullable field repair · 2026-12-02

Admin content writes normalize legacy nullable destination image/SEO and category description/image/tag fields to empty strings before validation. This preserves editing of imported records without changing IDs or content bootstrap. The editor permits optional fields, reports expired sessions and non-JSON/network failures without clearing edits, validates sections JSON and ignores blank article paragraph lines. Fields are disabled during writes. Regression tests cover nullable record updates in addition to existing CRUD/reference/audit checks. No schema migration or credentials change. Production authenticated writes require separate verification.


## Hallmark brand redesign · 2026-12-02

User approved full site redesign while retaining the existing colors and fonts. `hallmark-brand.css` is loaded last and keeps Playfair Display, DM Sans, DM Mono and the index.css palette. Homepage now separates editorial copy/search from the existing Sigiriya photograph; destination grids, journey/guide treatments and account/trip/admin surfaces share capped measures and spacing. Shared nav uses active route indicators and a keyboard skip control is available. No page, handler, form, API or CMS field was removed. Existing metadata/copy remains intact; no proof or image sources were invented. Planner keeps its viewport shell as expressly requested. Global font and color replacement is prohibited. Browser and static validation limits must be reported honestly; no Hallmark linter certification is implied.


## Cinematic and discovery foundation · 2026-12-02

New brief retains brand but requests cinematic photography. cinematic.css now follows the editorial layer, using original photography, transform/opacity motion and reduced-motion fallback without new dependencies. App pages are React.lazy modules in a Suspense boundary. GlobalSearch reads only public hydrated database content; private trips/accounts are excluded. Map now renders only validated stored coordinates, with missing coordinates reported rather than fabricated. Selection centers the camera and reset fits mapped stops; preview actions reuse saved places/local route APIs. Four frontend domain tests include geography validity. The full brief is not complete: see premium-upgrade-assessment.md for routing, CMS, auth, terrain, provider and verification gaps. No database/schema/environment changes.

Verification for this increment: frontend lint/build and four domain tests; backend build and eight content/trip tests passed. Local public-content fixture used for browser checks because production API returned HTTP 429. Fixture removed before publication. OSM tile loading and live authenticated production CRUD remain unverified. Bundled Sigiriya hero resolves using the Vite base path.

## Public content recovery · 2026-12-02

ContentBoundary respects Retry-After for failed reads, backs off other failures from 15 seconds up to 3 minutes, throttles duplicate successful focus/navigation refreshes for 5 seconds and aborts pending reads on unmount. Retry stays disabled during cooldown. Loaded data remains visible after transient failures; no hardcoded catalog or private cache was introduced. CMS invalidation refreshes bypass the success throttle but respect failure cooldown. Search Escape stops propagation to the planner underneath. Frontend lint/build and five domain tests passed; browser verified disabled retry control after connection failure. Production content/API/authenticated CRUD are not verified because requests from this environment fail/return 429. No backend, schema or dependency change.

## Planner save and handoff · 2026-12-02

The viewport planner now saves title, duration, pace, budget style, traveler type, interests and route IDs in a validated versioned device sketch. Metadata is namespaced by traveler ID or guest; legacy pinned IDs remain browser-local for compatibility. Map/home route additions update the saved sketch and notify the homepage. Trip creation restores these fields, removes IDs no longer present in the content catalog and asks Family/Group travelers to confirm their exact party size. The device itinerary preserves the selected route order. A storage failure keeps the planner open instead of navigating away. This remains a device sketch, not a synchronized private trip until the existing trip creation form is submitted. No backend/schema/dependency changes. Frontend lint/build and seven domain tests pass; live authenticated production writes remain unverified.

## 14. Homepage photography and discovery

The homepage under `src/home/` renders editorial copy, navigation and bundled Sri Lankan photography immediately. `ContentBoundary` hydrates published content from `GET /api/content`; recovery controls remain when the content service is unavailable.

Following the user's 2026-12-02 revision, the hero is a manually selected photo sequence. It has no automatic landscape timer, introductory animation, pause/play control, graphics settings, or WebGL renderer. Discover scrolls to the destination showcase. The homepage no longer mounts the 3D island atlas or its fallback section. The existing Locations and planner maps are unchanged.

Homepage colors use the original index.css navy/indigo, teal, lavender and cool-white theme. Light panels use navy text; photo overlays keep light text and lavender highlights. The existing logo and Playfair Display/DM Sans/DM Mono typography remain. Journey chapter motion and photo interactions continue to respect reduced motion. Three.js source files and dependencies remain retained but are not included in the homepage renderer; geographic/photographic credits remain in public/images/CREDITS.md.


## Restore original theme and simplify homepage · 2026-12-02

User requested removal of the circled animation controls and the 3D island map section. Homepage no longer mounts IslandExplorer, IslandTerrain or LivingLandscape. The hero uses manually selected photographs; automatic scene cycling, introduction, graphics settings and pause/play controls are removed. Discover now targets the destination showcase. Existing Locations and planner 2D maps remain available. living.css maps the homepage to the original navy/indigo, teal, lavender and cool-white tokens; fonts/logo are unchanged. No backend/schema/dependency changes. Lint/build and seven frontend tests pass. Browser checked 390px frame: navy-on-cool-white header colors, no horizontal overflow, no canvas/control panel, manual landscape change and discovery navigation. Published content could not be loaded in the preview, so no live CMS/write verification is claimed.

## Planner duration and starting location · 2026-12-02

DurationInput stores editing text verbatim, permits clearing/backspace/replacement and reports positive-integer/1–30-day validation on blur or actions. Invalid duration prevents generation/save/export/handoff. StartPointSelect is required in the viewport planner and trip-creation form, with no implicit origin. It lists published CMS places plus Colombo, Jaffna and Negombo city origins. Colombo reuses Travel Desk coordinates; Jaffna/Negombo remain unlocated until published with coordinates. Missing coordinates are omitted from maps and use labelled geographic/catalog/180-minute transfer fallbacks.

plannerInputs orders copied/deduplicated stops from the chosen origin. The first stop cannot be removed/reordered behind another stop. Start changes regenerate map/list order and summaries. Sketch persistence/export and CreateTrip carry startPoint; device/private itineraries begin there. Backend validates optional startPoint, reloads linked destination coordinates from Neon, and retains legacy CMB behavior only for older API clients without a startPoint. Origins persist through existing itinerary items, so no schema migration is required. Departure buffers still assume CMB as disclosed. Custom origin markers use item coordinates and never become public catalog records. Map SVG minimum-height/display collisions found during QA are fixed.

Validation: frontend lint, TypeScript/Vite build and 12 unit/component integration tests pass; Prisma generation, backend build and 9 content/trip/API tests pass. Component tests use React Testing Library/JSDOM/user-event (dev dependencies only). Pages CI runs lint and frontend tests before building. Browser QA used a temporary local public-content fixture: 320/390px and desktop (1348px), raw duration clear/type/keyboard Tab, Colombo/Kandy/Galle generation, marker/route-line visibility and no horizontal overflow. No application React warnings observed; browser-extension metadata errors are unrelated. Real Safari/iOS hardware and live authenticated Neon writes remain unverified. All temporary QA files removed; production configuration unchanged.
