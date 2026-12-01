# Changelog

## 2026-12-02 — Cinematic and discovery foundation

Added searchable overlay across current destinations, experiences and field notes; Ctrl/Cmd K, debounce, keyboard selection, recent-search recording, error-free empty state and focus restoration. Lazy page modules reduce the main bundle. Hero is cinematic while preserving original image and credits. CSS perspective/marker motion respects reduced motion. Removed name/region coordinate guesses and omitted invalid coordinate records; added regression tests. Map reset fits available markers, selection centers the map, previews provide save/add/view actions. No new dependencies, schema or API changes.

Remaining broad-brief phases are listed in docs/premium-upgrade-assessment.md.

## Public content recovery · 2026-12-02

ContentBoundary respects Retry-After for failed reads, backs off other failures from 15 seconds up to 3 minutes, throttles duplicate successful focus/navigation refreshes for 5 seconds and aborts pending reads on unmount. Retry stays disabled during cooldown. Loaded data remains visible after transient failures; no hardcoded catalog or private cache was introduced. CMS invalidation refreshes bypass the success throttle but respect failure cooldown. Search Escape stops propagation to the planner underneath. Frontend lint/build and five domain tests passed; browser verified disabled retry control after connection failure. Production content/API/authenticated CRUD are not verified because requests from this environment fail/return 429. No backend, schema or dependency change.
