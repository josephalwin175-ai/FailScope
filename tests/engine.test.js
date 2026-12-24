import test from "node:test";
import assert from "node:assert/strict";
import { simulate, analyze } from "../shared/engine.js";
import { project } from "../server/schema.js";
function graph(ids, links = "") {
  return {
    name: "Test",
    nodes: [...ids].map((id) => ({
      id,
      name: id,
      type: "API",
      position: { x: 0, y: 0 },
    })),
    edges: links
      .split(" ")
      .filter(Boolean)
      .map(([source, target, opt]) => ({
        source,
        target,
        kind: opt ? "optional" : "required",
      })),
  };
}
test("empty and isolated services", () => {
  assert.equal(simulate(graph(""), []).impact, 0);
  assert.equal(simulate(graph("a"), ["a"]).impact, 100);
});
test("five hop nodes, cause and reset without mutation", () => {
  const g = graph("abcde", "ab bc cd de");
  const r = simulate(g, ["e"]);
  assert.equal(r.failed, 5);
  assert.equal(r.services[0].cause, "b");
  assert.equal(simulate(g, []).healthy, 5);
});
test("shared database ranks first including the forced service", () => {
  assert.deepEqual(analyze(graph("abcd", "ad bd cd?"))[0], {
    name: "d",
    id: "d",
    failed: 3,
    degraded: 1,
    impact: 75,
  });
});
test("degradation stops at the direct optional consumer", () => {
  assert.deepEqual(
    simulate(graph("abc", "ab bc?"), ["c"]).services.map((s) => s.status),
    ["healthy", "degraded", "forced"],
  );
});
test("cycles terminate, failure takes precedence, simultaneous roots stay forced", () => {
  const r = simulate(graph("abcd", "ab ba bc ad?"), ["c", "d"]);
  assert.deepEqual(
    r.services.map((s) => s.status),
    ["failed", "failed", "forced", "forced"],
  );
  assert.equal(r.failed, 4);
});
test("two-node required cycle stays healthy until one node is forced", () => {
  const g = graph("ab", "ab ba");
  const healthy = simulate(g, []);
  assert.deepEqual(
    healthy.services.map(({ status, cause }) => ({ status, cause })),
    [
      { status: "healthy", cause: null },
      { status: "healthy", cause: null },
    ],
  );

  const failed = simulate(g, ["a"]);
  assert.deepEqual(
    failed.services.map(({ status, cause }) => ({ status, cause })),
    [
      { status: "forced", cause: null },
      { status: "failed", cause: "a" },
    ],
  );
});
test("duplicate, dangling and self links rejected", () => {
  for (const links of ["ab ab?", "ac", "aa"])
    assert.equal(project.safeParse(graph("ab", links)).success, false);
});
