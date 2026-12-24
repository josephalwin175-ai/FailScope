# Code0 development journal

Codex assisted with the initial build and testing. On 2026-12-24, Code0 in VS Code supported the review and two test changes below. The automated test results come from separate runs after the edits.

## 1. Application analysis
Prompt: Review shared/engine.js, client/main.jsx and server/app.js; explain communication, propagation, reverse dependencies, cycles, simultaneous failures, optional links, complexity and limitations using E-Commerce examples.

Code0 explained reverse breadth-first traversal, direct optional degradation, local live analysis and server-side saved-run recomputation. It noted that impact excludes degraded services, only one cause is retained, and the model omits redundancy and recovery.

**My verification.** In the E-Commerce template, I simulated an Email service outage. I saw 67% system health and checked why Order service was degraded. Email was unavailable, but its link was optional. This explains the gauge reading. Four healthy services out of six round to 67%. Order service was still available with reduced functionality.

Outcome: No application code changed. The analysis guided the focused tests below.

## 2. Required-cycle test
Prompt: Add a focused engine test for an unseeded two-node required cycle and one forced node; explain the queue and cause, leave application logic unchanged, and do not run tests.

Code0 added a test in `tests/engine.test.js`: both nodes remain healthy without a seed; forcing A leaves A forced with no cause and fails B with cause A.

**Verification.** I ran the Node suite locally with `npm.cmd test`. The [cycle test](../tests/engine.test.js) checks both statuses and causes. With A forced, the queue visits A and then B. B cannot enqueue A again because A is already in the unavailable set.

Outcome: The new cycle regression test passed; application logic was not changed.

## 3. Stale simulation revision
Prompt: Expand the API lifecycle test to check that a stale simulation revision returns 409 and preserves the current project and history; leave server logic unchanged and do not run tests.

Code0 extended `tests/api.test.js` to submit a simulation using the old revision after an update, expect 409, and check the winning project and existing history.

**Verification.** The same local test command runs the [API lifecycle test](../tests/api.test.js) against an isolated MongoDB database. The test uses `web`, which survives the update, so an invalid service ID cannot explain the rejection. After the 409 it reads the project and history again and compares both with their expected contents.

Outcome: The expanded API lifecycle test passed against local MongoDB; server logic was not changed.

**Repeat run.** The automated recheck passed all eight Node tests, including the new cycle case and the extended API test. The API change adds assertions inside an existing test, so only the cycle case increases the test count.
