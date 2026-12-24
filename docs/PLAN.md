# FailScope delivery plan

Goal — demonstrate how a dependency decision changes outage impact, without touching real infrastructure.

| Phase           | Implementation                                                     | Exit check                                                                |
| --------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| 1. Scope        | Map brief to workflows, define graph direction and data boundaries | Trace a database failure on paper                                         |
| 2. Domain       | Validate graphs, propagate outages, rank risks                     | Unit tests cover chains, cycles, mixed edges and multiple outages         |
| 3. Persistence  | Build Express project routes and MongoDB storage                   | Exercise create, update, reopen, history and delete against isolated data |
| 4. Editor       | Build React Flow canvas, templates, service and link inspectors    | Add, drag, connect, change and remove services                            |
| 5. Simulation   | Explain causes, rank outages, store and compare snapshots          | Change a required dependency to optional and compare the same outage      |
| 6. Verification | Run tests, build, browser walkthrough and capture screenshots      | Confirm results, fix regressions, record limitations                      |
| 7. Handoff      | Write setup, demo, study guide and Code0 journal                   | Check clean checkout, record genuine extension use before submission      |

## Decisions

A directed arrow goes from consumer to dependency. If Web → API → DB are required, losing DB takes down all three. Making API → DB optional leaves Web healthy and API degraded under the direct-only degradation rule. This is a simulation of declared contracts, not a recommendation to make data storage optional.

Use Node's native test runner and MongoDB driver. Keep the engine independent of Express and React. Save a small graph as a single document, with bounded snapshot history. Keep the demo local to one trusted user. No cloud access, billing or real outages.
