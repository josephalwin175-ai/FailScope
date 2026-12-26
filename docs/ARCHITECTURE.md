# Architecture

## From a click to a result

[App](../client/main.jsx) keeps the draft graph and the IDs of services switched off by the user. [Canvas](../client/Canvas.jsx) renders the graph. [Panels](../client/Panels.jsx) displays the calculated states and saved comparisons.

An arrow from Orders to Email means Orders uses Email. To find what breaks when Email stops working, the [engine](../shared/engine.js) looks in the opposite direction.

1. Index each required dependency by its consumers.
2. Start a queue with the disabled services. Add each newly failed consumer to a set before queuing it. This prevents duplicate visits and stops cycles.
3. Scan optional links. A surviving service degrades if an optional dependency is offline. Degraded services remain available to their callers.

The engine keeps the first shortest failure path it finds. The inspector also lists the immediate required dependencies that are down when more than one has failed. For example, a MongoDB outage takes down both Auth service and Payments. Order service lists both, even though the path shown goes through Auth service.

For V services and E links, one simulation takes O(V + E) time and space. Analyze repeats it V times, then sorts by failed count, degraded count and name.

## Storage

A project contains a name, nodes, edges, a revision and up to 20 snapshots. Each node has a stable ID, name, type and position. Links use IDs so renaming a service preserves connections.

[Express](../server/app.js) validates incoming graphs against the [schema](../server/schema.js). Updates match both the project ID and revision, then increment the revision in the same MongoDB operation. An old tab gets a 409 instead of overwriting newer work. Delete has no revision check.

Saving a changed diagram and appending a scenario are separate writes. If the second request fails, the diagram may already be saved. Each snapshot contains its own graph, forced IDs and result so later edits leave earlier comparisons intact.

## HTTP API

All paths start with `/api/projects`.

| Method | Path | Result |
| --- | --- | --- |
| GET | / | Project summaries, newest edits first |
| POST | / | Create a diagram at revision 0 (201) |
| GET | /:id | Diagram without history |
| PUT | /:id | Update the diagram using its revision |
| DELETE | /:id | Delete the project and history (204) |
| POST | /:id/analyze | Rank outages for the stored diagram |
| POST | /:id/simulate | Save a run with forced IDs and revision (201) |
| GET | /:id/history | Newest scenarios first |

The browser ranks the current draft locally, so unsaved changes appear immediately. The analysis endpoint uses the last saved version.

Invalid input returns 400, missing projects 404, stale writes 409 and requests over 128 KB 413. Unexpected storage failures return 500.
