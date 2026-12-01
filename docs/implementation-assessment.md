# Persistent trip foundation — technical assessment

Inspected: 2026-12-01. Scope: the first milestone in the implementation brief; later AI, booking/payment, and collaboration phases are excluded.

| Area | Current implementation |
| --- | --- |
| Stack | React 19, Vite 8, TypeScript, React Router/HashRouter; Express 5, Prisma 6.19.3, Zod, PostgreSQL |
| Architecture | GitHub Pages static frontend → public Vercel API → pooled Neon connection; migrations use DIRECT_URL |
| Public features | Destination search/filter/sort/details, editorial guides, experiences, route sketches, interactive OSM map, weather/currency/travel preparation, traveler accounts |
| Admin features | Separate admin login; destination/category/article/experience/journey/settings CRUD; transactional activity metadata, reference safeguards, document revisions |
| Existing models | Category, Destination, DestinationSection, AdminUser, User, SiteRecord, ContentImport, AdminChange |
| APIs | Public /content, /destinations, /categories, /health; separate traveler/admin auth; protected /admin/content collections |
| Deployment | Pages workflow installs/builds frontend with public API address; Vercel generates Prisma, compiles, applies additive migrations, imports content once, bootstraps configured admin |
| Reusable UI | Header/brand, cards, TripRouteMap, planner modal, user session helpers, loading/content boundary, CSS theme/mobile rules |
| Limitations | Browser-local favorites/routes/checklist; no trip entities or owner APIs; sketch planner; no persistent itinerary editing; JWT in localStorage; no reset/email verification |
| Baseline verification | Clean dependency install and frontend/backend build completed; frontend lint found 9 existing errors and 1 warning. Existing content tests use a Prisma substitute, not live PostgreSQL. Backend startup/health check performed separately. |

## Implementation order

1. Stabilize existing lint without replacing the UI or CMS.
2. Add SavedPlace, preparation progress, Trip, TripPreference, Itinerary, ItineraryDay, and ItineraryItem with foreign keys, owner indexes, soft deletion, and trip revisions.
3. Add traveler-authenticated saved-place and trip APIs with owner checks, validation, transactional writes, conflict detection, and locked-item protection.
4. Add an estimated scheduling domain module with local-date arithmetic and overlap validation. Preserve the current sketch planner as a guest fallback.
5. Add persistent saved-place synchronization, a trip dashboard, trip creation form, and a day-by-day editor; provide explicit device-only drafts when offline or signed out.
6. Test domain and API behavior, run existing checks/lint/builds/Prisma validation, publish both applications, and verify migration/deployment status and safe live reads.
7. Update agent.md, architecture.md, README, and a milestone report with actual results and remaining limits.

## Boundaries

This milestone does not claim live transport schedules, opening-hour guarantees, weather-aware optimization, reservations, collaboration, AI, or account recovery. Generated timings are planning estimates and require review. Production credentials and private trip data must never enter the public content snapshot.
