# FailScope from first click to database write

Read this beside the running E-Commerce template. Follow the links to open the exact files. The most useful exercise is to predict the visible result before each click.

## 1. What question can the tool answer?

Can customers still place orders when email is unavailable? A diagram alone cannot answer. The team must decide whether checkout waits for a successful email response. FailScope makes that assumption explicit, then calculates its consequences.

The sample models six logical services. One of them is named MongoDB. Disabling this node changes a JavaScript input. It does not stop the actual MongoDB process that stores your diagrams. Save a scenario while that node is down to demonstrate the distinction.

## 2. Start with the four technologies

| Layer   | Role                                                                 | Check it yourself                                                        |
| ------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| React   | Turns editing state and computed results into the diagram and panels | Disable a service and watch the gauge, arrows and causes update together |
| Express | Matches HTTP requests to handlers and returns JSON with status codes | Open the browser Network panel and save a project                        |
| Node.js | Runs the server, database client and tests outside the browser       | Read the start and test scripts in [package.json](../package.json)       |
| MongoDB | Persists diagrams and embedded scenario snapshots as BSON documents  | Save, refresh and select the project from the folder menu                |

React Flow handles pan, zoom, drag and connector geometry. Vite bundles React, styles and the local font. Zod checks incoming JSON. The official MongoDB driver is used directly. There are no Mongoose models or separate SQL tables.

## 3. Boot sequence

1. npm ci reads the lockfile for reproducible installation. npm run build starts Vite, reads [index.html](../index.html) and generates dist. Never edit dist directly.
2. npm start launches [server/index.js](../server/index.js). Node reads an optional .env. The server connects to MongoDB, checks it with a ping, constructs the Express app, and binds to 127.0.0.1. The default address is http://127.0.0.1:4310.
3. Express serves dist. Opening the page mounts App into the root element. [client/data.js](../client/data.js) supplies the initial E-Commerce diagram. No database seed is needed.
4. Development mode uses a second process. Vite serves the editable frontend and forwards /api requests to Express. A production build serves both from Express.

## 4. Learn the data model

A graph is a list of nodes and a list of directed links. A node represents a service and has a stable ID. A link refers to IDs, so renaming a service does not break its connections. Positions affect drawing only.

```json
{
  "name": "Checkout",
  "nodes": [
    {
      "id": "orders",
      "name": "Orders",
      "type": "Backend",
      "position": { "x": 0, "y": 0 }
    },
    {
      "id": "mail",
      "name": "Email",
      "type": "Email",
      "position": { "x": 0, "y": 150 }
    }
  ],
  "edges": [{ "source": "orders", "target": "mail", "kind": "optional" }]
}
```

The arrow reads “Orders depends on Email.” When Email fails, the effect travels back to Orders. Component types determine appearance. A queue icon does not implement retries. Only the declared edges determine failure behavior.

The server adds _id, revision, updatedAt and history. MongoDB creates the project ID. The UI creates new node IDs with crypto.randomUUID(). The pair of endpoint IDs uniquely identifies a directed edge. Opposite directions are distinct, so a cycle is valid.

## 5. Trace a frontend edit

Open [client/main.jsx](../client/main.jsx). React state holds the draft graph, dirty flag, forced service IDs, selection, modal, busy flag, notice and focus mode. A state setter schedules a render. Refs keep the React Flow instance, timer and edit stacks between renders without triggering a render on their own.

| Action                  | Handler and effect                                                                                                   |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Drop a component        | add converts screen coordinates into graph coordinates at the current zoom, assigns a unique name and appends a node |
| Move a node             | move replaces its position. Drag start checkpoints the diagram once, avoiding a history entry per mouse movement     |
| Draw a line             | connect rejects self-links and duplicates, creates a required edge and opens its inspector                           |
| Change a dependency     | change uses map to replace one edge, preserving the rest                                                             |
| Delete a service        | remove filters out the node, all incident edges and its forced ID                                                    |
| Undo or redo            | travel transfers diagram snapshots between two stacks. It keeps the current database identity and revision           |
| Select Simulate failure | toggle changes the forced list. React recomputes the result and ranking locally                                      |
| Reset failures          | Clears forced IDs and selection. The graph and stored snapshots survive                                              |

The editor remembers up to 40 prior diagram edits in memory. Switching projects clears those stacks. Undo restores diagram structure, not the simulation inputs. A saved scenario is a separate record stored in MongoDB.

[Canvas.jsx](../client/Canvas.jsx) adapts graph objects to React Flow nodes and edges. Handles are the top and bottom connection ports. [Hardware.jsx](../client/Hardware.jsx) draws service icons with SVG. [Panels.jsx](../client/Panels.jsx) renders the health gauge, inspector, ranking and dialogs. [style.css](../client/style.css) handles layout, colors and responsive breakpoints.

## 6. Trace the engine with a pencil

Read [shared/engine.js](../shared/engine.js). The exported simulate function is pure for valid input. It returns a new result without editing the graph or accessing storage.

- A Set holds unavailable IDs. Membership is fast and an ID can only occur once.
- A Map called consumers answers “which services require this dependency?” It reverses required edges once.
- A queue begins with all intentionally disabled IDs. An index walks forward through the array, including newly appended IDs.
- For each consumer that is still available, mark it down immediately, remember which dependency caused the failure, and enqueue it.
- Once all required failures have propagated, scan optional edges. If the target is down and the consumer survived, mark that consumer degraded. Degradation stops after this direct effect.
- Build a result row for every node. Forced means manually disabled. Failed means a required dependency failed. Degraded means still available with a missing optional dependency. Healthy means none of these conditions apply.

### Walk through the database outage

| Processed            | Newly down                             | Waiting next            |
| -------------------- | -------------------------------------- | ----------------------- |
| Initial forced input | MongoDB                                | MongoDB                 |
| MongoDB              | Auth service, Payments                 | Auth service, Payments  |
| Auth service         | Order service                          | Payments, Order service |
| Payments             | None, Order service was already marked | Order service           |
| Order service        | Storefront                             | Storefront              |
| Storefront           | None                                   | Empty                   |

Email remains healthy. Five services including the forced root are down. Impact is 5 ÷ 6 × 100 = 83.3%. The inspector can trace Storefront → Order service → Auth service → MongoDB. Payments is another valid cause. The first discovered required cause yields one shortest chain. Equal-length alternatives depend on edge order.

### Why a cycle cannot hang the app

For A → B and B → A, forcing A enqueues B. Processing B finds that A is already down, so the queue stops growing. With no forced root, both stay healthy. With both forced, both keep their forced status. The cause pointers always lead toward earlier discoveries.

### Compare email contracts

| Contract | Forced | Other failed | Degraded | Healthy | Impact |
| -------- | -----: | -----------: | -------: | ------: | -----: |
| Required |      1 |            2 |        0 |       3 |    50% |
| Optional |      1 |            0 |        1 |       4 |  16.7% |

The reduction is 33.3 percentage points. In the optional case health is 4/6, displayed as 67%. Impact and health do not add to 100% because the degraded service is counted separately. The gauge shows the healthy share. Ranking bars show hypothetical failure impact.

### How risk ranking works

analyze calls simulate once per service with just that service forced. It sorts by failed count, then degraded count, then service name. A top-ranked service has the largest modeled consequence. The program has no historical evidence about failure probability. A single isolated node scores 100% when it fails but causes zero downstream failures.

With V nodes and E edges the engine indexes and scans each edge a bounded number of times. One run takes O(V + E) time and space. All isolated runs plus sorting take O(V(V + E) + V log V) time. The current cap is 60 services and 180 links. A larger editor could cache results by topology so dragging a node does not repeat analysis.

## 7. Follow a save from the browser

Open DevTools → Network → Fetch/XHR, then perform each action. Use a disposable project.

| Action                           | Expected request and response                                                                                   |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Save a new diagram               | POST /api/projects returns 201 with _id and revision 0                                                          |
| Rename and save                  | PUT /api/projects/:id includes revision 0 and returns revision 1                                                |
| Click a risk row                 | Local preview, no HTTP request                                                                                  |
| Save scenario on a clean project | POST /api/projects/:id/simulate with forced IDs and revision returns 201                                        |
| Save scenario with dirty changes | A diagram save runs first, then the simulation request                                                          |
| Open History                     | GET /api/projects/:id/history returns newest first                                                              |
| Click Analyze                    | Local computation includes unsaved edits. POST /api/projects/:id/analyze separately supports persisted diagrams |
| Delete the disposable project    | DELETE /api/projects/:id returns 204 with no response body                                                      |

[client/data.js](../client/data.js) serializes JSON, handles empty 204 responses and throws errors for failed requests. The work helper in App displays feedback and releases the busy state in finally. The full [route contract](ARCHITECTURE.md) includes error codes.

## 8. Understand the server

[server/app.js](../server/app.js) exports createApp(db). Passing in a database lets tests supply isolated storage. Express parses JSON, routes requests under /api and serves the client build. A project ID parameter hook validates the MongoDB ID and loads the diagram without the history array.

[server/schema.js](../server/schema.js) validates trimmed labels, bounded coordinates, types, IDs, unique names and edge integrity. Client checks give fast feedback. Server checks still apply to requests sent outside the UI. A plain JSON payload cannot set the persisted impact or forge a scenario result because the backend recalculates it.

**Two-tab exercise.** Open the same saved revision in two tabs. Save a change in tab A. Attempt a different save in B. The update filter matches both project ID and revision. A increments the revision atomically. B gets HTTP 409 because its filter no longer matches. Record any edits you need from B before reopening. This check covers updates and snapshot creation. Delete does not use a revision check.

**Why embed history?** A small project and its snapshots share a lifetime. MongoDB appends a run with $push and keeps the last 20 with $slice. A later architecture edit does not rewrite those stored graphs. Project lists return only summary fields. A separate collection and pagination would suit long-term history. The diagram save and scenario append are two separate writes, so a failed append can leave a successfully saved diagram.

## 9. Explain testing and debugging

- [Engine tests](../tests/engine.test.js) use Node assertions on hand-sized graphs. Predict the counts on paper first.
- [API tests](../tests/api.test.js) use an ephemeral HTTP port and a uniquely named local MongoDB database. They verify real persistence, invalid references, conflict responses, snapshot stability and deletion.
- [Browser workflows](../browser/workflow.spec.js) drive Chrome through diagram editing and the before/after example. [Layout tests](../browser/layout.spec.js) check narrow and laptop widths, dialogs, focus mode and edit history.
- A real bug surfaced when missing cause fields came back from MongoDB as null while JSON had omitted undefined fields. Setting the missing cause explicitly to null made saved and fresh results consistent. The integration test checks the full round trip.

## 10. Answer these without reading

1. Why do arrows point toward dependencies while outages move the other way?
2. Why mark a consumer before enqueuing it? Show the shared database example.
3. How can health be 67% when impact is only 16.7%?
4. Which UI actions contact the database? Demonstrate with the Network panel.
5. What happens if saving a changed diagram succeeds but creating its scenario fails?
6. Why is a degraded dependency still usable? What assumption would you change for partial failure propagation?
7. Why would making email optional in a real checkout require engineering work? Discuss a queue, retries and avoiding duplicate emails.
8. What is missing for a public multi-user deployment? Discuss authentication, project ownership checks, resource limits, secret handling and backups.

A strong demonstration finishes by identifying one simplification. For example, a real storefront may still support browsing during checkout failure. Represent those routes as separate capabilities if that distinction matters.
