# Ceylon Trail — project working guide

Last updated: 2026-12-01 (Asia/Colombo).

## Purpose and continuity

This is the working guide for changes to `Rajaka-jay/Ceylon-Trail`. Read this file and [architecture.md](architecture.md) before changing the project. [AGENTS.md](AGENTS.md) points automated coding agents here.

Keep both documents current as part of each relevant change:

- Update this file when project requirements, working conventions, operational steps, constraints, or outstanding work change.
- Update `architecture.md` when routes, schemas, data ownership, dependencies, authentication, integrations, deployment, or system behavior change.
- Record what is implemented and verified separately from proposed work. Never describe a planned feature as shipped.
- Include documentation updates in the same commit or pull request as the implementation when practical.
- For documentation-only changes, check accuracy and links; application builds are not needed unless code also changes.

## User requirements

- Preserve the existing navy/indigo, teal, lavender, and cool-white theme and established typography.
- Keep mobile headers compact, account and saved controls usable, and tap targets at least 44px.
- Use real, relevant Sri Lankan photographs. Do not add empty image slots or unrelated stock imagery. Preserve required image credits.
- Keep planning, browsing, account, weather, and content workflows in the project. External map tiles, weather feeds, and currency feeds are integrations; explicit directions links currently open Google Maps.
- Public content and admin editors must use the same Neon database. Do not restore a separate hardcoded public catalog.
- Administrators manage destinations, categories, field notes, experiences, journeys, and supported page settings. Preserve authorization on every write.
- Changes are expected to be completed and published when requested; do not stop after describing a plan.

## Current implementation

- React/TypeScript/Vite frontend: `serendib-frontend/`, deployed on GitHub Pages.
- Express/TypeScript/Prisma backend: `serendib-backend/`, deployed on Vercel.
- Neon PostgreSQL stores accounts and published content.
- Public content loads through `GET /api/content`. `ContentBoundary` hydrates the shared frontend data modules and refreshes on navigation/focus, after admin saves, and every 30 seconds while visible.
- Admin content editing is at `/admin/destinations` and `/admin/content/:kind`; the dashboard is `/admin/dashboard`.
- Destination coordinates, interests, visit duration, descriptions, and detail sections are editable. Maps and planning consume those records.
- Content bootstrap imports the former public catalog once, guarded by `ContentImport(public-guide-v1)`.
- Admin content mutations and their `AdminChange` activity records are written in a database transaction.

## Important paths

| Area | Path |
| --- | --- |
| Public app and hash routes | `serendib-frontend/src/App.tsx` |
| Public content loading | `serendib-frontend/src/components/ContentBoundary.tsx` |
| Shared content bindings | `serendib-frontend/src/data/{travelPlaces,guides,siteContent}.ts` |
| Admin content editor | `serendib-frontend/src/pages/AdminContent.tsx` |
| Admin overview | `serendib-frontend/src/pages/AdminDashboard.tsx` |
| Public map | `serendib-frontend/src/components/TripRouteMap.tsx` |
| Mobile layout | `serendib-frontend/src/mobile-layout.css` |
| Content editor styling | `serendib-frontend/src/content-admin.css` |
| Backend app | `serendib-backend/src/server.ts` |
| Content API, validation, transactions | `serendib-backend/src/content.ts` |
| Account authentication | `serendib-backend/src/auth.ts` |
| Schema and migrations | `serendib-backend/prisma/` |
| One-time public content import | `serendib-backend/src/seed-content.ts` |
| Imported catalog source | `serendib-backend/src/bootstrap-content.json` |
| Admin bootstrap | `serendib-backend/src/seed-admin.ts` |
| Content integration checks | `serendib-backend/tests/content.test.cjs` |
| Pages deployment | `.github/workflows/deploy-pages.yml` |
| Vercel build and routing | `serendib-backend/vercel.json` |

## Safe changes to content and storage

1. Inspect the current schema, API, and public consumers before editing a collection.
2. Make schema changes with a new migration. Keep existing rows, IDs, credentials, and content unless the task explicitly requires changing them.
3. Preserve the IDs imported from the old guide: saved places and route selections use destination IDs.
4. Never rerun the legacy `npm run seed` against production casually: that script updates existing sample destinations. Production uses the marker-guarded `seed-content.ts` instead.
5. Never delete the import marker to refresh content. Use the admin editors, or a separately reviewed data migration.
6. A successful empty database response is an empty collection. Do not repopulate it from client-side examples after an admin deletion.
7. Keep writes behind backend `requireAdmin`; the frontend route guard is only a navigation convenience.
8. Do not expose admin activity records, credentials, account tables, or environment secrets in the public content response.
9. Keep reference checks: categories with destinations and destinations with linked experiences cannot be deleted until references are reassigned or removed.
10. Preserve `SiteRecord.revision` checks to prevent stale edits to articles, experiences, journeys, and settings.

## Secrets and environments

- Backend-only: `DATABASE_URL`, `DIRECT_URL`, `JWT_SECRET`, and optional bootstrap `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- Never commit secret values, password hashes, tokens, full database connection strings, or copied production `.env` files.
- Vite variables are public build output. Only put the public API address in `VITE_API_URL`.
- Admin passwords are user-chosen; do not invent or publish default credentials. Admin bootstrap creates missing accounts and preserves existing passwords.
- The production API base is `https://ceylon-trail.vercel.app/api`. The branch/deployment aliases may require Vercel Authentication and must not replace the public production URL in the Pages build.

## Development and validation

Use package commands from their correct directories; running `npx prisma` at repository root can download the wrong Prisma version.

```bash
cd serendib-backend
npm ci
npx prisma generate
npm run build
node --test tests/content.test.cjs tests/trips.test.cjs
npm run dev
```

```bash
cd serendib-frontend
npm ci
npm run lint
node --test tests/travel-data.test.cjs
npm run build
npm run dev
```

The frontend development proxy expects the API at `http://localhost:5000`. Configure local backend environment variables before starting it. Apply local migrations only to the intended development database.

For behavior changes, run checks relevant to the changed paths. The content integration checks use an in-memory Prisma substitute; they do not prove that live Neon writes or migrations work. Verify deployments and representative public API reads separately. Never claim production CRUD was exercised when only mocked checks ran.

For UI changes, check representative phone widths (320/390/600px) and desktop. Preserve keyboard labels, focus visibility, loading/error states, image alternatives, and reduced-motion support. If preview infrastructure fails, state that limit and use available build/API checks; do not pretend visual checks passed.

## Publishing and reporting

- Publish source changes to the existing repository; preserve GitHub Pages and Vercel hosting.
- Frontend changes trigger the Pages workflow. Backend production builds generate Prisma, compile TypeScript, deploy migrations, import content once, and optionally bootstrap the admin.
- Confirm each deployment's terminal status. Read representative live content endpoints after schema/data changes.
- Report the outcome, relevant validation, and remaining limitations. Do not expose secrets in logs or replies.
- Stage source files explicitly. The repository still tracks dependency files under `node_modules`; do not commit installation-generated changes to them as part of feature work.

## Known limitations and follow-up work

- Favorites and private trips now synchronize to Neon. Route sketches, the Travel Desk checklist and theme remain browser-local. Preparation persistence APIs exist but are not yet connected to the checklist UI.
- Authentication uses one-day JWT bearer tokens stored in localStorage. Email verification, password reset, refresh tokens, and server-side session revocation are not implemented.
- General editorial page settings currently cover the homepage hero/planner and About introduction/story; other fixed interface copy remains in components.
- The activity log covers the new admin content editor endpoints. Legacy destination mutation endpoints remain for compatibility and do not write this log.
- `SiteRecord` edits use revision checks; relational category/destination edits currently do not provide equivalent optimistic concurrency control.
- Guide slugs are validated but are not constrained uniquely within JSON content by the database.
- The migration/CRUD checks run locally against mocks; production content counts and representative public pages were verified after publication on 2026-12-01.
- The dependency directories committed to the repository should be removed in a separate cleanup with lockfile/build validation.

## Maintenance record

| Date | Change | Evidence |
| --- | --- | --- |
| 2026-12-01 | Fixed public API routing and sign-in configuration | Public API responded; traveler registration, login, and profile verification passed. |
| 2026-12-01 | Improved mobile header, hero, search, and Sri Lanka image | Build/Pages deployment passed; representative mobile widths reviewed. |
| 2026-12-01 | Added safe production admin bootstrap | Vercel deployment log confirmed admin account creation. |
| 2026-12-01 | Unified public/admin content in Neon | 12 destinations, 4 categories, 3 guides, 8 experiences, 3 journeys, 2 settings records returned live; local CRUD checks and both builds passed. |
| 2026-12-01 | Added project working guide and architecture documentation | Documentation checked against source and deployment configuration. |


## Private trip development rules

The first milestone adds SavedPlace, PreparationProgress, Trip, TripPreference, Itinerary, ItineraryDay and ItineraryItem. Keep all private endpoints behind requireTraveler and owner checks. Admin tokens must not bypass traveler ownership. Keep revision compare-and-swap writes transactional; preserve locked schedules and return conflicts rather than silently overwriting edits.

Trip routes are `/trips`, `/trips/new`, `/trips/:id`. Reuse the existing map and theme. Guest favorites and drafts require explicit account import; retain account-isolated caches and pending saved-place changes. Label all generated times as estimates. Never imply road routing, live schedules, bookings or opening-hour validation has been implemented.

Use `tests/trips.test.cjs`, frontend `tests/travel-data.test.cjs`, and optional isolated `tests/migrations.test.cjs` alongside the original content test. Document actual production deployment verification separately. AI, payment/booking and collaboration implementation must wait until this foundation is verified.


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

## Living homepage · 2026-12-02

The homepage opens with a once-per-tab intro and authentic Sri Lanka photography. It layers an optional 3D photo mesh and atmospheric effects over the base scene. Graphics settings, pause and reduced motion control the visual experience. The island atlas supports terrain, province and district filtering, zoom, camera rotation and 2D access. Search and map actions use published CMS records and the existing saved-place and planner services. Continue to use the existing HashRouter, Pages workflow, and Vercel public API.

Run frontend lint, the Pages build, automated suites and a browser check any time renderer entry points or the homepage layout change. Exercise software or unavailable WebGL, reduced motion, keyboard search, map selection, and 320/390/600px navigation. See the architecture and bundled credits for data and asset provenance.

## Restore original theme and simplify homepage · 2026-12-02

User requested removal of the circled animation controls and the 3D island map section. Homepage no longer mounts IslandExplorer, IslandTerrain or LivingLandscape. The hero uses manually selected photographs; automatic scene cycling, introduction, graphics settings and pause/play controls are removed. Discover now targets the destination showcase. Existing Locations and planner 2D maps remain available. living.css maps the homepage to the original navy/indigo, teal, lavender and cool-white tokens; fonts/logo are unchanged. No backend/schema/dependency changes. Lint/build and seven frontend tests pass. Browser checked 390px frame: navy-on-cool-white header colors, no horizontal overflow, no canvas/control panel, manual landscape change and discovery navigation. Published content could not be loaded in the preview, so no live CMS/write verification is claimed.

## Planner duration and starting location · 2026-12-02

DurationInput stores editing text verbatim, permits clearing/backspace/replacement and reports positive-integer/1–30-day validation on blur or actions. Invalid duration prevents generation/save/export/handoff. StartPointSelect is required in the viewport planner and trip-creation form, with no implicit origin. It lists published CMS places plus Colombo, Jaffna and Negombo city origins. Colombo reuses Travel Desk coordinates; Jaffna/Negombo remain unlocated until published with coordinates. Missing coordinates are omitted from maps and use labelled geographic/catalog/180-minute transfer fallbacks.

plannerInputs orders copied/deduplicated stops from the chosen origin. The first stop cannot be removed/reordered behind another stop. Start changes regenerate map/list order and summaries. Sketch persistence/export and CreateTrip carry startPoint; device/private itineraries begin there. Backend validates optional startPoint, reloads linked destination coordinates from Neon, and retains legacy CMB behavior only for older API clients without a startPoint. Origins persist through existing itinerary items, so no schema migration is required. Departure buffers still assume CMB as disclosed. Custom origin markers use item coordinates and never become public catalog records. Map SVG minimum-height/display collisions found during QA are fixed.

Validation: frontend lint, TypeScript/Vite build and 12 unit/component integration tests pass; Prisma generation, backend build and 9 content/trip/API tests pass. Component tests use React Testing Library/JSDOM/user-event (dev dependencies only). Pages CI runs lint and frontend tests before building. Browser QA used a temporary local public-content fixture: 320/390px and desktop (1348px), raw duration clear/type/keyboard Tab, Colombo/Kandy/Galle generation, marker/route-line visibility and no horizontal overflow. No application React warnings observed; browser-extension metadata errors are unrelated. Real Safari/iOS hardware and live authenticated Neon writes remain unverified. All temporary QA files removed; production configuration unchanged.
