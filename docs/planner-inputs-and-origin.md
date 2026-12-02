# Planner input and origin repair

Implemented: editable duration text, required origin selection, deduplicated origin-based route order, private/device itinerary handoff and custom origin map markers. Existing controls, tabs, colors and persistence remain.

| Files | Change |
| --- | --- |
| src/components/DurationInput.tsx, StartPointSelect.tsx | Reusable labelled inputs and validation |
| src/domain/plannerInputs.ts | Validation, origin options, estimated route ordering |
| src/components/PlannerWorkspace.tsx | Raw duration state, required start, generation/save/export guards |
| src/domain/plannerSketch.ts, tripDrafts.ts | Persist origin and create anchored device drafts |
| src/pages/TripCreate.tsx, TripDetail.tsx; src/api/trips.ts | Origin handoff, safe custom markers, input types |
| src/components/TripRouteMap.tsx; src/planner-workspace.css | Custom-origin actions, marker/line rendering, mobile input sizing |
| Backend src/tripPlanning.ts, tripValidation.ts, trips.ts | Validate origin and generate from it with authoritative linked coordinates |
| Frontend tests/planner-flow.test.cjs, travel-data.test.cjs | 12 unit/component tests; clear/replace/backspace/errors, starts, deduplication, full device handoff |
| Backend tests/trips.test.cjs | Origin unit cases and authenticated API integration with mock Prisma (9 total backend tests) |
| Frontend package.json/package-lock.json; deploy-pages.yml | Dev-only testing dependencies; CI validation |
| agent.md, architecture.md, API_DOCUMENTATION.md, TESTING.md, CHANGELOG.md | Contract, QA, limitations |

All src paths are relative to serendib-frontend unless labelled backend.

Verified: frontend lint/build/type check and 12 tests; backend Prisma generation/build and 9 tests. Browser checks at 320/390px and 1348px, keyboard replacement/Tab, origin regeneration, map markers and visible sequence lines. Used a local content fixture; no fixture is published.

Limits: durations retain the existing 1–30 day range. Routes are geographic estimates/straight sequence lines, not road-network directions. Jaffna/Negombo city origins lack coordinates until CMS records supply them; they stay first in the itinerary with an omission/fallback notice. Colombo reuses existing city coordinates, not an exact hotel/airport pickup. Departure buffers still use CMB. No real iOS/Safari hardware or production authenticated writes were tested. No database migration or new environment variables.
