# How I used Code0 in FailScope

I used the Code0 extension in VS Code to understand the simulation, test two edge cases and improve the service inspector.

## 1. Understanding the health score

I asked Code0 to explain what happens when an optional service goes down. It walked me through the [simulation code](../shared/engine.js) and explained why a service can lose a feature and still keep running.

I tried this in the E-Commerce example by switching off Email. The gauge showed 67% health and Order service was marked as degraded. That made sense once I counted the boxes. Four of the six services were healthy, Email was down, and Orders could still accept orders without sending confirmations.

## 2. Checking a circular dependency

I asked Code0 to add a [test](../tests/engine.test.js) for two services that depend on each other. I wanted to check whether the simulation would keep going in circles.

I ran `npm.cmd test` locally. The test passed. Both services stayed healthy until A was switched off. B then failed because it needed A. The simulation stopped there because it had already counted A.

## 3. Saving a simulation from an outdated tab

If I open a project in two tabs and edit it in one, the other tab still has the old version. Code0 extended the [API test](../tests/api.test.js) to try saving a simulation from that older version.

The test used a service that still existed, so a missing service couldn't explain the rejection. The server returned `409 Conflict`. The test then read back the project and its history and confirmed that neither had changed. This check passed in the same local test run.

## 4. Showing why Order service failed

When MongoDB goes down, both Auth service and Payments stop working. Order service needs both, but the inspector used to show only the path through Auth service.

I asked Code0 to update the [inspector](../client/Panels.jsx) so it lists all the required services that are down when there’s more than one. It uses the connections already on the diagram and the current service statuses. The failure calculation stayed the same.

Code0 also added a [Playwright test](../browser/workflow.spec.js). The first run failed because the browser was still loading an older build. After rebuilding, the same test passed. The inspector showed **Auth service** and **Payments** together and kept the original path from Order service through Auth service to MongoDB.

The browser checks also confirmed that the list disappears after a reset and stays hidden when only one required service is down. Running `npm run e2e` now rebuilds the frontend first.
