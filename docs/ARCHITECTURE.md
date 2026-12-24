# FailScope architecture and interview guide

## Trace a click

1. client/main.jsx owns the current graph, selected service or edge, forced IDs and save state. Canvas.jsx adapts graph records to React Flow nodes and edges. Coordinates belong to the diagram. Selection and colors are derived UI state.
2. Clicking Simulate failure changes the forced IDs. shared/engine.js calculates affected services from scratch. Panels.jsx shows health, causes, ranked outages and comparisons. Reset clears the forced inputs.
3. Save scenario writes dirty project changes first. client/data.js sends the forced IDs and revision. server/app.js reloads the graph, validates the request and computes the authoritative result. The browser cannot submit an invented impact.
4. MongoDB appends the graph, forced IDs, revision, time and result as one snapshot. Editing a link later does not mutate earlier snapshots.

## Why the traversal works

A → B means A needs B. A failure at B flows in the opposite direction. Index consumers by dependency, seed a queue with all manually disabled services and process required links first. Add a consumer only when it is first marked down. This bounds the queue to the number of services even if A and B require one another.

After propagation, scan optional links. A surviving consumer degrades when an optional target is down. A degraded service is still available, so degradation stops there. A required failure takes precedence. The interface follows one cause per service to explain an outage. Multiple simultaneous causes are possible.

A single simulation costs O(V + E) time and space for V services and E links. Ranking simulates V independent outages and sorts them, taking O(V(V + E) + V log V) time. This is appropriate for the capped diagrams. The chart measures consequence, without a probability estimate.

**Impact** = 100 × (forced + indirectly failed) / total. **Health** = 100 × healthy / total. Degraded services appear in neither numerator. An empty graph shows a dash. Percentage-point changes use unrounded values.

## REST contract

All paths are under /api/projects. JSON errors have an error field. Project fields are name, nodes and edges. A node has an id, name, type and position with x and y. An edge has source, target and kind, either required or optional.

| Method and suffix  | Input                        | Success                                          |
| ------------------ | ---------------------------- | ------------------------------------------------ |
| GET /              | None                         | 200 summaries, most recently edited first        |
| POST /             | Diagram                      | 201 project with _id and revision 0              |
| GET /:id           | None                         | 200 diagram without history                      |
| PUT /:id           | Diagram and revision         | 200 diagram with incremented revision            |
| DELETE /:id        | None                         | 204 project and embedded history removed         |
| POST /:id/analyze  | None                         | 200 isolated outage rankings for persisted graph |
| POST /:id/simulate | forced ID array and revision | 201 recalculated and saved snapshot              |
| GET /:id/history   | None                         | 200 newest snapshots first                       |

Invalid payloads return 400. Unknown projects return 404. A stale write returns 409. Requests exceeding 128 KB return 413. Unexpected storage errors return 500 without exposing a database connection string.

## Tradeoffs

- Documents keep reads simple and bounded. The latest 20 snapshots share the project lifetime. A separate collection would suit long-term audit history.
- A revision in the MongoDB update filter makes a concurrent save fail cleanly. Diagram save and snapshot creation are separate requests. If the second fails, the diagram can still be saved.
- The preview and persisted analysis share one implementation to avoid rule drift. The preview never writes data.
- The graph describes logical availability. It cannot infer real failover, queue delivery guarantees, retries or latency from a line on a diagram.

## Practice exercise

Draw Web → Orders → Email. Force Email with both links required. Predict the failed count and identify the queue order. Make the second link optional and repeat. Then add Orders → Web as a required edge and reason about why the cycle terminates. Verify each prediction in the editor.
