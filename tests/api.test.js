import test from "node:test";
import assert from "node:assert/strict";
import { MongoClient } from "mongodb";
import { once } from "node:events";
import { createApp } from "../server/app.js";

test("project lifecycle and immutable simulation history in local MongoDB", async (t) => {
  const client = new MongoClient("mongodb://127.0.0.1:27017", {
    serverSelectionTimeoutMS: 3000,
  });
  const db = client.db(
    "failscope_test_" + crypto.randomUUID().replaceAll("-", ""),
  );
  const server = createApp(db).listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(async () => {
    server.close();
    try {
      await db.dropDatabase();
    } finally {
      await client.close();
    }
  });
  async function call(path = "", method = "GET", body, status = 200) {
    const res = await fetch(
      "http://127.0.0.1:" + server.address().port + "/api/projects" + path,
      {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      },
    );
    assert.equal(res.status, status);
    if (status !== 204) return res.json();
  }
  const graph = {
    name: "Test",
    nodes: ["web", "db"].map((id) => ({
      id,
      name: id,
      type: "API",
      position: { x: 10, y: 12 },
    })),
    edges: [{ source: "web", target: "db", kind: "required" }],
  };
  await call("", "POST", { ...graph, nodes: [] }, 400);
  const doc = await call("", "POST", graph, 201);
  const path = "/" + doc._id;
  assert.deepEqual(await call(path), doc);
  assert.equal((await call()).length, 1);
  assert.equal((await call(path + "/analyze", "POST"))[0].impact, 100);
  await call(
    path + "/simulate",
    "POST",
    { forced: ["missing"], revision: 0 },
    400,
  );
  const run = await call(
    path + "/simulate",
    "POST",
    { forced: ["db"], revision: 0 },
    201,
  );
  assert.equal(run.result.failed, 2);
  const edited = { ...doc, edges: [], nodes: [doc.nodes[0]] };
  const updated = await call(path, "PUT", edited);
  await call(
    path + "/simulate",
    "POST",
    { forced: ["web"], revision: doc.revision },
    409,
  );
  assert.deepEqual(await call(path), updated);
  assert.deepEqual(await call(path + "/history"), [run]);
  await call(path, "PUT", edited, 409);
  assert.deepEqual((await call(path)).edges, []);
  assert.deepEqual(await call(path + "/history"), [run]);
  await call(path, "DELETE", undefined, 204);
  await call(path, "GET", undefined, 404);
});
