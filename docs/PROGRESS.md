# Development record

## Phase 1 — Scope and acceptance

Converted the supplied brief into the [delivery plan](PLAN.md). Selected a single-user local editor, bounded history and a shared simulation module. Defined the demo around an e-commerce checkout and an optional confirmation email.

## Phase 2 — Simulation and validation

Implemented reverse breadth-first traversal and separate optional-link handling. Six Node tests passed for isolated nodes, reset, chains, a shared database, optional links, cycles, simultaneous failures and invalid graphs. The schema rejects self-links, duplicate pairs and references to missing services.

## Phase 3 — API and storage

Implemented eight routes, startup database ping, storage error responses and optimistic concurrency. The first API test found that JSON omitted an undefined cause while MongoDB returned null. Normalized missing causes to null. Reran the test against a temporary MongoDB database. Create, read, analyze, simulate, edit, stale update rejection, history preservation and deletion passed.

## Phase 4 — Visual editor

Built a React Flow editor with nine component types, three templates, selectable arrows, draggable nodes and project management. The browser test starts with a blank canvas, adds two components, drags one, draws an edge, renames a service and confirms deletion removes the attached edge.

## Phase 5 — Risk analysis and comparison

Added ranked isolated previews, simultaneous outages, status indicators, cause tracing, reset and persisted scenario comparisons. Verified that a MongoDB outage in the six-service template makes five services unavailable. One service remains healthy.

## Phase 6 — Browser verification and fixes

Reviewed real Chrome screenshots. The first layout pushed failure details below the ranking. Moved the live explanation and save controls ahead of secondary analysis. Added changed links and service transitions to the comparison. Reran the production build, seven Node tests and two Playwright workflows successfully. Vite emitted nonblocking warnings about ignored client directives in dependencies.

| Email failure | Failed | Degraded | Healthy | Impact |
| ------------- | -----: | -------: | ------: | -----: |
| Required      |      3 |        0 |       3 |    50% |
| Optional      |      1 |        1 |       4 |  16.7% |

The browser workflow saved the first case, reopened the project from MongoDB, changed the link and saved the second. The report showed a change of −33.3 percentage points.

## Phase 7 — Handoff

Prepared the README, screenshots, architecture study notes and pending Code0 exercises. Installed frigga.code0 v2.3.8. No extension-assisted review has been recorded. Before submitting, complete three to five real activities with your own checks, update the README, review the public contents, publish to GitHub and verify the repository from a signed-out browser. No email or submission has been sent.

Clean checkout verification passed with npm ci, the production build, seven Node tests and both browser workflows. The running loopback app and projects endpoint returned HTTP 200.

## Phase 8 — Editor refinement

Replaced the dark panel design with a light drafting surface and original SVG service illustrations. Added a Queue component, a segmented health gauge, reversible diagram edits, focus mode, keyboard shortcuts, a quick guide and in-app dialogs. Queue is a visual service type and uses the same dependency rules as other nodes.

The 1280 × 720 review showed a floating toolbar covering the database port. Added asymmetric fit padding and verified the port was visible. Captured the editor, outage and comparison again. The production build, seven Node tests and four Chrome tests passed. Browser coverage now includes 1280 × 720 and 390 × 844 layouts, rename, dialog cancellation, keyboard undo and redo, and focus mode. Touch-only connection drawing was not independently tested on a physical phone.
## Phase 9 - Code0 and demo check

On 2026-12-24, Code0 supported the application review and two regression test changes. I ran the Node suite locally and checked the optional email dependency in the browser. The health gauge showed 67% and Order service was degraded. See [the journal](CODE0_USAGE.md) for prompts, checks and outcomes. The Phase 7 note reflects the earlier state.

The Node suite passed (8 passed, 0 failed); the production build succeeded with dependency directive warnings. In the local E-Commerce demo, MongoDB failure affected 5 of 6 services; Email failure left 1 failed and 1 degraded. Both scenarios were saved and compared.
