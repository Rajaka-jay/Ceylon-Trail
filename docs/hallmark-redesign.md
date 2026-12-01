# Ceylon Trail brand redesign

Scope: full site visual system; user explicitly retains the current palette, fonts, logo, content and functionality.

## Design and files

Added `serendib-frontend/src/hallmark-brand.css`, loaded last by main.tsx. Updated shared Header links to NavLink and added a keyboard skip control. Updated agent.md and architecture.md. No route, form, handler, CMS field or API removed. No library, image source, schema, production secret or hosting configuration added.

The homepage changes from text over a photograph to an editorial/search column beside the original Sigiriya photograph, keeping photo credits. Catalog cards, journeys and field notes have distinct compositions; shared containers, control sizing and typography carry through public, account, trip and admin surfaces. Navy, indigo, teal, lavender, cool white, Playfair Display, DM Sans and DM Mono are retained. The expressly requested full viewport planner remains a task workspace.

## Verification

Frontend lint/build and three existing frontend data tests passed. Browser review covered desktop homepage, destination search for Ella, planner opening/closing, 390px homepage and 320px trip dashboard. Mobile review exposed and corrected a hero stacking issue. Active route indication, visible focus and reduced motion overrides are included.

Hallmark guidance was read from Nutlope/hallmark through GitHub. Its external render linter and fresh-context reviewer were not run; this report does not claim a clean Hallmark gate verdict or a full WCAG audit. Legacy uppercase copy, metadata punctuation and existing imagery remain rather than changing CMS content without editorial review. Authenticated production admin writes were not exercised by this visual pass. No new proof claims or testimonials were added.

## Remaining verification

Inspect signed-in account, populated private itineraries and admin forms with real sessions; review intermediate tablet widths, all dark-mode combinations and long translated content. Existing backend CRUD repair is preserved. Visual changes do not constitute verification of production CRUD.
