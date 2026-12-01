# Ceylon Trail

Sri Lanka discovery and private trip planning, preserving the editorial guide and administrator CMS.

React 19 + TypeScript + Vite + HashRouter on GitHub Pages → Express 5 + Prisma 6.19.3 on Vercel → Neon PostgreSQL. Public content remains shared with the admin studio through `/api/content`.

## Local setup

Use Node 24. Configure the backend `.env` from its example with development-only `DATABASE_URL`, `DIRECT_URL` and `JWT_SECRET`. Configure optional admin bootstrap credentials yourself; no default admin password is shipped.

```bash
cd serendib-backend
npm ci
npx prisma generate
npx prisma migrate deploy
npx tsx src/seed-content.ts
npm run seed:admin -- --if-configured
npm run dev
```

The content import runs once behind `ContentImport(public-guide-v1)`. Never remove that marker or casually run the legacy `npm run seed` against production.

```bash
cd serendib-frontend
npm ci
npm run dev
```

The development proxy targets localhost:5000. For separate hosting set public `VITE_API_URL=https://ceylon-trail.vercel.app/api`. Database and JWT secrets belong only on the backend.

## Trip foundation

Open `/#/trips` to list private account trips and device drafts. `/#/trips/new` collects dates, duration, travelers, pace, budget style, interests and destinations. `/#/trips/:id` edits each day's activities, times, destinations and notes, adds rest periods/days, moves activities, shows the existing map and exports JSON.

Account itineraries include estimated geographic transfers, rest/check-in buffers and a CMB return buffer for trips longer than two days. Times are Sri Lanka local times; dates are calendar dates. They are not live road routes, flight schedules or verified opening hours. Guest drafts remain explicitly device-only until imported/uploaded after sign-in.

Saved destinations synchronize to the signed-in account. Guest favorites are imported explicitly from Account. Failed changes stay queued locally for retry. Private itinerary saves use revision checks; locked activities require explicit unlocking before schedule changes.

## Verification

```bash
cd serendib-backend
npm ci
npx prisma generate
npm run build
node --test tests/content.test.cjs tests/trips.test.cjs
npx prisma validate
npx prisma migrate status
```

The last two commands require configured database URLs; migration status requires an accessible database. API integration tests use a transactional Prisma substitute with real JWT validation. The optional isolated PostgreSQL migration test uses PGlite:

```bash
npm install --prefix /tmp/ceylon-migration-check @electric-sql/pglite --ignore-scripts --no-audit --no-fund
PGLITE_MODULE=/tmp/ceylon-migration-check/node_modules/@electric-sql/pglite node --test tests/migrations.test.cjs
```

```bash
cd serendib-frontend
npm ci
npm run lint
node --test tests/travel-data.test.cjs
npm run build
```

## Deployment and documentation

Push frontend changes to main for the existing Pages workflow. Keep Vercel rooted at `serendib-backend`; its existing production build generates Prisma, compiles, applies migrations and runs marker-guarded content/admin bootstrap. No reset or destructive seed is needed. CORS permits Pages, the production domain and local development; optional `CORS_ORIGINS` adds exact origins.

See [architecture.md](architecture.md), [agent.md](agent.md), [technical assessment](docs/implementation-assessment.md) and [milestone report](docs/trip-foundation-report.md).

AI, reservations/payments, collaboration, comprehensive road/opening-hour validation, account recovery and companion mode are later phases, not features of this milestone.


## Cinematic discovery update

Use the Search control or Ctrl/Cmd K to search current destinations, field notes and experiences. Page modules are loaded on demand. The map uses only stored valid coordinates and reports unavailable coordinates. Cinematic CSS and subtle perspective effects retain the original palette/type and respect reduced motion. See DESIGN_SYSTEM.md, API_DOCUMENTATION.md, DATABASE_SCHEMA.md, TESTING.md, DEPLOYMENT.md, CHANGELOG.md and docs/premium-upgrade-assessment.md. The assessment records unimplemented parts of the larger product brief.
