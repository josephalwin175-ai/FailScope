# Code0 development notes

I used Code0 in VS Code after the first version was working. Codex assisted with the original implementation and testing.

## Why did the gauge show 67%?

I asked Code0 to trace an outage through the browser, the [shared engine](../shared/engine.js) and the API. It explained how a service can keep running when an optional dependency fails.

I switched off Email in the E-Commerce sample. The gauge showed 67% and Order service was degraded. Four of the six services were fully healthy. Email was offline and Orders could still take orders without sending confirmations.

## What happens when two services need each other?

Code0 added a [two-node cycle test](../tests/engine.test.js). With neither service disabled, the queue starts empty and both stay healthy. When A is disabled, B fails because it needs A. The engine has already marked A as unavailable, so it stops there.

I ran `npm.cmd test` locally. The new test passed without changes to the simulation logic.

## Can an older tab save the wrong result?

Code0 extended the [API lifecycle test](../tests/api.test.js) to submit a simulation after the project revision had changed. The test deliberately used a service that still existed. This isolated the stale revision from a possible invalid service ID.

The same test suite checked the 409 response and read back the diagram and history. Both matched their expected contents. This added assertions to an existing test rather than a separate test case.
