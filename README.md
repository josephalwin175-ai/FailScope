# FailScope

Explore how a single unavailable dependency can interrupt an application. Draw a system, disable services, trace the outage and compare a design change against the same failure.

![FailScope editor with six e-commerce services](docs/editor.png)

## Quick start

Use Node.js 24 with npm and a running local MongoDB server on port 27017. Run these commands from the project root.

```sh
npm ci
npm run build
npm start
```

Open [FailScope](http://127.0.0.1:4310). No seed step is required. The sample architecture is an unsaved draft. Save it to create a MongoDB project. Use the folder button next to the logo to open or delete projects.

For configuration, copy .env.example to .env and change MONGODB_URI, MONGODB_DB or PORT. Keep credentials out of Git. If MongoDB is unavailable, check the service and connection string, then restart the server. If the port is occupied, stop the existing server or choose a different port.

For development, keep npm start running and run npm run dev in another terminal. Open the Vite URL. The Vite proxy expects port 4310. Update vite.config.js if you change the API port. Rebuild before using the production URL after frontend edits.

## Try the 90-second demo

1. Start with **E-Commerce**. Choose **Analyze** and preview MongoDB using the arrow. Five of six services are unavailable, including MongoDB. Select Storefront to trace one path back to the cause.
2. Reset failures. Click the dashed line from Order service to Email service. Choose **Required** to model checkout waiting for email confirmation.
3. Select Email service and choose **Simulate failure**. Three services fail. Choose **Save scenario**, which also saves the diagram.
4. Select the same line and choose **Optional**. Keep Email service disabled. Select the canvas background and save this second scenario.
5. Open **History**. The outage now affects one service. Order service is degraded and Storefront is healthy. Failure impact drops from 50% to 16.7%, a reduction of 33.3 percentage points.

Changing a link is a hypothesis. In a real checkout system, an optional email dependency would require handling failed deliveries outside the critical order path.

![Database outage and dependency explanations](docs/outage.png)

![Before and after comparison for an email outage](docs/comparison.png)

## Build your own diagram

- Choose New or a template. Drag components from the library, or click to add. Drag a node to reposition it.
- Connect a consumer's bottom handle to its dependency's top handle. Click the line to change its type or remove it. Select a service to rename, remove, disable or restore it.
- Disable multiple services one at a time. A risk report preview replaces the active selection with one isolated outage. Reset clears only the simulated failures.
- The pencil renames the project. Save persists diagram changes. History keeps the 20 most recent saved runs per project. Deleting a project also removes its history.
- Use the floating toolbar to undo, redo, zoom or fit the map. Ctrl/⌘ Z undoes a diagram edit. Add Shift to redo. Focus mode hides both panels. The question mark opens a quick guide.

## Architecture

![FailScope architecture showing local previews, server verification and MongoDB persistence](docs/architecture.svg)

React and React Flow render the graph. Vite bundles the frontend. Node.js and Express serve the build and JSON API on the same loopback address. Zod validates input. The MongoDB driver stores each small diagram and its bounded history in one document.

The browser uses the shared JavaScript engine for immediate previews, including unsaved edits. The server recalculates saved scenarios from the stored graph. A revision check prevents stale edits and stale simulation requests from overwriting a newer diagram.

Follow the [annotated code walkthrough](docs/WALKTHROUGH.md) for a worked queue trace and browser-to-database example. See also the [architecture and API contract](docs/ARCHITECTURE.md), [phase plan](docs/PLAN.md) and [development record](docs/PROGRESS.md).

## Tests

```sh
npm test
npm run build
npm run e2e
```

The Node suite uses a uniquely named temporary database on local MongoDB and removes it after the run. Playwright requires Google Chrome, local MongoDB and free port 4378. It launches its own server using the failscope_browser_test database. Set BROWSER_CHANNEL to msedge for an installed Microsoft Edge. Set CAPTURE to 1 to refresh the README screenshots during browser tests.

## Development tools and assessment status

OpenAI Codex assisted with the initial implementation, testing and documentation. Code0 in VS Code supported three follow-up activities. The [development journal](docs/CODE0_USAGE.md) records the prompts and results.

| Task | How Code0 helped | Outcome |
| --- | --- | --- |
| Understand failure propagation | Traced the reverse dependency map and explained why degradation stops at a direct optional consumer. | Identified the difference between unavailable and degraded services in the checkout example. |
| Test a required cycle | Added a two-node regression test with and without a forced outage. | With no outage both nodes stay healthy. Forcing A fails B exactly once and preserves A as the root. |
| Check a stale save | Extended the API test to submit an old revision with a service that still exists. | The API returned HTTP 409. The newer project and saved history were unchanged. |

**My verification.** I disabled Email service in the E-Commerce template. The health gauge showed 67%, and Order service was degraded because email was unavailable. That matched the optional link. Four of six services stayed healthy, one was degraded and one was offline. I also ran `npm.cmd test` locally. The [engine tests](tests/engine.test.js) check the cycle and the [API integration test](tests/api.test.js) checks that a rejected save leaves the project and history intact.

## Scope and limitations

This is a local, single-user design tool. There is no account isolation. Keep the API on loopback. The model handles required and optional links only. It does not inspect real infrastructure, model retries or redundancy, or predict outage probability. The editor is designed for desktop use. Limits are 60 services, 180 links and 48 characters per name. Unsaved drafts and active failures are held in browser memory.
