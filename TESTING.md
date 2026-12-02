# Testing

Frontend: npm ci; npm run lint; npm run build; node --test tests/travel-data.test.cjs from serendib-frontend. Backend: npm ci; npx prisma generate; npm run build; node --test tests/content.test.cjs tests/trips.test.cjs from serendib-backend. Configure development URLs for prisma validate/migrate status. Optional PGlite migration checks are documented in README.

Four frontend domain tests cover saved retries/account isolation, drafts, overlap detection and valid stored coordinates. Existing backend CRUD tests use a Prisma substitute, not Neon. Browser checks and production checks must be listed separately. No full Lighthouse, browser matrix, authenticated production CRUD, terrain or external service certification is implied.

2026-12-02 increment: frontend lint/build passed; 4 domain tests passed; backend build and 8 content/trip tests passed. Local fixture browser checks verified Ella search navigation, map/list selection, route-save feedback, bundled hero photo and narrow screen rendering (320px/390px; 320px document width matched viewport). External API returned HTTP 429, and OSM tiles were unavailable in this environment. Fixture is not shipped. Live Neon/authenticated writes, all viewport sizes and complete end-to-end flows are not verified.

Recovery increment: five frontend tests pass, including server Retry-After seconds/date, invalid headers, capped exponential delay and success reset. Browser confirmed disabled cooldown control after network failure. Frontend lint and production build pass. Backend unchanged.

Planner handoff: seven frontend tests pass, including metadata persistence, identity separation, invalid storage, removed IDs, explicit empty route and route-order preservation. Lint and build pass. No backend changes.

## Living homepage checks · 2026-12-02

- Frontend ESLint, TypeScript and GitHub Pages-mode production build passed. The Pages build uses `/Ceylon-Trail/` and the production API base. Vite reports a size warning for the lazy-loaded Three.js/Fiber chunk, about 243 kB gzip.
- Seven frontend tests and nine backend tests passed, including isolated PGlite migration coverage. Backend TypeScript compilation passed.
- Headless Chromium used the production frontend build and a captured response from the live public content API. Desktop checks covered all eight landscapes, pause, graphics override, keyword search, history navigation, 3D and 2D atlas, bookmark action, planner handoff and destination-card navigation.
- Mobile checks covered 320 px and 600 px with WebGL disabled and 390 px with reduced motion. Each showed the photo hero and 2D atlas, had no horizontal overflow, and supported mobile navigation.
- Render timing was sampled in headless Chromium with a two-vCPU limit and software WebGL. That environment uses Low automatically. Forcing the 3D renderer on it was visibly slower. Hardware GPU frame rates and live authenticated writes were outside this verification.

Planner input release: `cd serendib-frontend && npm ci && npm run lint && npm test && npm run build` (12 tests). `cd serendib-backend && npx prisma generate && npm run build && node --test tests/content.test.cjs tests/trips.test.cjs` (9 tests). See docs/planner-inputs-and-origin.md for QA scope and remaining limitations.
