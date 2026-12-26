# Build notes

The original [plan](PLAN.md) started with the simulation rules. That made it possible to test a graph before building the editor.

## Bugs found during development

- A missing failure cause disappeared from the JSON response but came back from MongoDB as null. Returning an explicit null kept saved and freshly computed results consistent. The [API test](../tests/api.test.js) compares both.
- On a 1280 × 720 screen the floating toolbar covered the bottom connection port. Extra space below the diagram keeps it clear when fitting the map.
- During an outage the animated dashed stroke made required links look optional. Required links now stay solid. The inspector describes the consequence of changing a link using the actual service names.

## Checks

The [browser tests](../browser/workflow.spec.js) create and edit diagrams, simulate database and email failures, reopen a saved project and compare two snapshots. The [layout tests](../browser/layout.spec.js) exercise the controls at laptop and phone viewport sizes. Touch gestures on physical phones remain untested.

The [Code0 notes](CODE0_USAGE.md) cover the email outage, the cycle test, the stale simulation request and the change to the service inspector.
