# Code0 development journal
Initial implementation was built with Codex before these activities. On 2026-12-24, Code0 was used in VS Code with the Copilot provider. The output and checks below were reviewed with AI assistance; they are not claims that the candidate personally performed them.

## 1. Application analysis
Prompt: Review shared/engine.js, client/main.jsx and server/app.js; explain communication, propagation, reverse dependencies, cycles, simultaneous failures, optional links, complexity and limitations using E-Commerce examples.

Code0 explained reverse breadth-first traversal, direct optional degradation, local live analysis and server-side saved-run recomputation. It noted that impact excludes degraded services, only one cause is retained, and the model omits redundancy and recovery.

Verification: The engine, client data flow, server route and E-Commerce template were reviewed, and `npm.cmd test` passed (7 passed, 0 failed). Source and tests supported the core explanation; the suggested improvements were not all tested.

Outcome: No application code changed. The analysis guided the focused tests below.

## 2. Required-cycle test
Prompt: Add a focused engine test for an unseeded two-node required cycle and one forced node; explain the queue and cause, leave application logic unchanged, and do not run tests.

Code0 added a test in `tests/engine.test.js`: both nodes remain healthy without a seed; forcing A leaves A forced with no cause and fails B with cause A.

Verification: The diff was reviewed and the queue traced against `shared/engine.js`; `npm.cmd test` passed with 8 passed, 0 failed and 0 skipped. Code0 did not run the tests.

Outcome: The new cycle regression test passed; application logic was not changed.

## 3. Stale simulation revision
Prompt: Expand the API lifecycle test to check that a stale simulation revision returns 409 and preserves the current project and history; leave server logic unchanged and do not run tests.

Code0 extended `tests/api.test.js` to submit a simulation using the old revision after an update, expect 409, and check the winning project and existing history.

Verification: The diff and server revision check were reviewed; `web` was confirmed as a retained service. `npm.cmd test` passed with 8 passed, 0 failed and 0 skipped. Code0 did not run the tests.

Outcome: The expanded API lifecycle test passed against local MongoDB; server logic was not changed.