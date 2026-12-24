# Code0 development journal

**Pending.** The frigga.code0 extension was installed in VS Code. Installation alone is not an assessment activity. Codex built and tested the initial implementation. The following are planned reviews for the candidate, not claims of completed Code0 use.

Open this folder in VS Code and use the [required extension](https://marketplace.visualstudio.com/items?itemName=frigga.code0). Complete account setup as needed. Use only this project as context. Keep credentials and account details out of screenshots.

## 1. Investigate cyclic failures

Ask Code0 to trace the queue in shared/engine.js for A → B → A with B disabled, then ask about both nodes disabled at once. Draw the two traces by hand. Add a test for an unseeded cycle and check that it stays healthy. Run npm test.

## 2. Review data integrity

Ask Code0 to review server/schema.js and the PUT handler for stale revisions, duplicate links and deleted dependencies. Use a two-tab edit and compare with tests/api.test.js. Check whether a stale update returns 409 and preserves the winning version. Document a concrete suggestion you evaluated.

## 3. Improve the service inspector

Ask Code0 to inspect client/Panels.jsx and suggest how to display multiple immediate causes without losing the shortest explanation. Try a small change on a branch. Force two dependencies, compare against a hand-drawn graph and test reset. Record what you accepted or rejected.

## 4. Extend browser coverage

Ask Code0 for a Playwright test that verifies two simultaneous outages then restores one. Check the expected counts independently before adding the test. Run npm run build and npm run e2e. Review the actual results.

## Record for each real activity

- Date and task
- Prompt and relevant file
- Code0 response summary
- Decision and reasoning
- Independent check, expected and actual result
- Outcome and commit or redacted screenshot

Replace this plan with three to five real records and summarize them in README.md before submission.
