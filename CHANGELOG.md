# Changelog

## 2026-12-02 — Cinematic and discovery foundation

Added searchable overlay across current destinations, experiences and field notes; Ctrl/Cmd K, debounce, keyboard selection, recent-search recording, error-free empty state and focus restoration. Lazy page modules reduce the main bundle. Hero is cinematic while preserving original image and credits. CSS perspective/marker motion respects reduced motion. Removed name/region coordinate guesses and omitted invalid coordinate records; added regression tests. Map reset fits available markers, selection centers the map, previews provide save/add/view actions. No new dependencies, schema or API changes.

Remaining broad-brief phases are listed in docs/premium-upgrade-assessment.md.

## Public content recovery · 2026-12-02

ContentBoundary respects Retry-After for failed reads, backs off other failures from 15 seconds up to 3 minutes, throttles duplicate successful focus/navigation refreshes for 5 seconds and aborts pending reads on unmount. Retry stays disabled during cooldown. Loaded data remains visible after transient failures; no hardcoded catalog or private cache was introduced. CMS invalidation refreshes bypass the success throttle but respect failure cooldown. Search Escape stops propagation to the planner underneath. Frontend lint/build and five domain tests passed; browser verified disabled retry control after connection failure. Production content/API/authenticated CRUD are not verified because requests from this environment fail/return 429. No backend, schema or dependency change.

## Planner save and handoff · 2026-12-02

The viewport planner now saves title, duration, pace, budget style, traveler type, interests and route IDs in a validated versioned device sketch. Metadata is namespaced by traveler ID or guest; legacy pinned IDs remain browser-local for compatibility. Map/home route additions update the saved sketch and notify the homepage. Trip creation restores these fields, removes IDs no longer present in the content catalog and asks Family/Group travelers to confirm their exact party size. The device itinerary preserves the selected route order. A storage failure keeps the planner open instead of navigating away. This remains a device sketch, not a synchronized private trip until the existing trip creation form is submitted. No backend/schema/dependency changes. Frontend lint/build and seven domain tests pass; live authenticated production writes remain unverified.

## Restore original theme and simplify homepage · 2026-12-02

User requested removal of the circled animation controls and the 3D island map section. Homepage no longer mounts IslandExplorer, IslandTerrain or LivingLandscape. The hero uses manually selected photographs; automatic scene cycling, introduction, graphics settings and pause/play controls are removed. Discover now targets the destination showcase. Existing Locations and planner 2D maps remain available. living.css maps the homepage to the original navy/indigo, teal, lavender and cool-white tokens; fonts/logo are unchanged. No backend/schema/dependency changes. Lint/build and seven frontend tests pass. Browser checked 390px frame: navy-on-cool-white header colors, no horizontal overflow, no canvas/control panel, manual landscape change and discovery navigation. Published content could not be loaded in the preview, so no live CMS/write verification is claimed.
