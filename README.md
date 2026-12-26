# FailScope

Can customers still place an order if the store can't send a confirmation email? FailScope lets you draw the services involved, switch one off in the diagram and see what else breaks.

I built FailScope with React, Node.js, Express and MongoDB. The simulation runs on the diagram, so you can try an outage without touching a running service.

![E-Commerce service map and failure rankings](docs/editor.png)

## Run locally

Use Node.js 24, npm and a running MongoDB server. From the repository root, run

```sh
npm ci
npm run build
npm start
```

Open [localhost on port 4310](http://127.0.0.1:4310). The sample is an unsaved draft. Click **Save** to keep it, then use the folder menu to reopen it.

By default the app connects to `mongodb://127.0.0.1:27017` and uses the `failscope` database. To change the connection, database or port, copy [.env.example](.env.example) to `.env` and edit the values. Keep credentials out of Git.

For frontend development, leave the API running and use `npm run dev` in another terminal. Open the Vite URL. Its proxy expects port 4310. If you change the API port, update [vite.config.js](vite.config.js) too.

## Try the checkout example

1. Open **E-Commerce**. Click the dashed line between Order service and Email service, then choose **Required**.
2. Select Email service and click **Simulate failure**. Email, Orders and Storefront go offline. Click **Save scenario**.
3. Leave Email offline. Click the same line and choose **Optional**. Orders is now degraded and Storefront works again. Save this scenario too.
4. Open **History**. The share of offline services drops from 50% to 16.7%. In a real checkout, the team would still need to handle delayed email delivery.

![Comparison of required and optional email delivery](docs/comparison.png)

To build your own diagram, drag a component onto the canvas. Connect the bottom of a service to the top of a service it needs. Select a box or line to edit it. **Analyze** ranks single outages. To combine outages, disable services individually. **Reset failures** clears the simulation and keeps your diagram.

## How it works

![React preview, Express API, MongoDB and the shared engine](docs/architecture.svg)

React Flow handles the editor. The browser and the Node.js server share a [simulation engine](shared/engine.js). The browser previews edits immediately. When you save a scenario, Express validates the request with Zod and runs the calculation again using the stored diagram. MongoDB keeps the project and its latest 20 snapshots together.

[Architecture and API](docs/ARCHITECTURE.md) · [Build notes](docs/PROGRESS.md) · [Database outage screenshot](docs/outage.png)

## Tests

```sh
npm test
npm run e2e
```

The Node tests cover graph behavior and API requests against a temporary local MongoDB database. Playwright starts a separate server on port 4378 with the `failscope_browser_test` database. Install Chrome or set `BROWSER_CHANNEL` to `msedge` if you use Edge. Set `CAPTURE=1` to refresh the screenshots.

## Development with Code0

I used Code0 in VS Code to understand the simulation, test two edge cases and improve the service inspector. I tried the email outage in the editor and ran `npm test` locally.

| Task | Code0 contribution | Check and result |
| --- | --- | --- |
| Trace an email outage | Explained why optional failures stop at the direct consumer. | I disabled Email and saw Orders degrade. Four of six services stayed healthy, which explains the 67% reading. |
| Test a cycle | Added a test for two services that require each other. | I ran the Node suite. Both stay healthy until A is disabled, then B fails with A as its cause. |
| Test an outdated save | Extended the API test to submit a simulation against an older project revision. | The test passed. The server returned 409 and preserved both the latest diagram and its history. |
| Show multiple failures | Updated the inspector and added a Playwright test. | After a rebuild, the test confirmed that Order service listed both Auth service and Payments and still showed the original failure path. |

[Code0 notes and test references](docs/CODE0_USAGE.md)

I also used Codex for help with the initial implementation, tests and documentation.

## Limits

FailScope models the dependencies you draw. It gives every service equal weight and doesn't simulate retries, backups, traffic or recovery times. The percentages describe this diagram. They don't measure uptime. Projects support up to 60 services and 180 links. The app is for local use and has no user accounts or access controls.
