# Premium upgrade assessment — 2026-12-02

The supplied brief spans ten phases. Existing baseline: React 19/Vite/HashRouter static frontend; Express/Prisma6 on Vercel; Neon content and private trips; separate traveler/admin JWTs. Existing brand and production architecture are retained.

Already implemented: shared CMS content bootstrap, destination/category/guide/experience/journey/settings CRUD; nullable-field repair; private trip schema and owner APIs; day editor with locking/revisions; saved places; full viewport sketch planner; OSM map; weather/currency utilities. These are not all verified with authenticated production writes.

Priority defects found: map fabricates coordinates from names/regions when database coordinates are absent; every route is eagerly bundled; no global content search; latest homepage is editorial rather than the requested cinematic posture. This increment fixes those boundaries before introducing GPU effects.

Design decision: CSS perspective and transform/opacity motion plus native browser APIs provide useful visual depth without installing multiple animation engines. Actual terrain needs a licensed, reliable elevation provider; do not substitute an illustrated island for geographic data. Retain the 2D OSM map. No paid AI, terrain provider, WebGL framework or authentication migration is introduced.

Remaining full-brief work includes reliable road routing, clustering, complete media management, provider metadata, extended CMS entities, traveler profile/recovery/email delivery, secure collaboration, advanced budgets/reservations, weather/transport verification, Lighthouse/whole-site E2E and authenticated production checks. Do not present this increment as completion of the entire brief.
