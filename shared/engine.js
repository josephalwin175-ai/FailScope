export const types = [
  "Frontend",
  "Backend",
  "Database",
  "Cache",
  "API",
  "Storage",
  "Auth",
  "Email",
  "Payment",
  "Queue",
];

// A dependency outage flows backwards along arrows to consumers.
export function simulate({ nodes, edges }, forced) {
  const down = new Set(forced);
  const causes = new Map();
  const consumers = new Map(nodes.map((n) => [n.id, []]));
  for (const edge of edges) {
    if (edge.kind === "required") consumers.get(edge.target).push(edge.source);
  }
  // Visit each unavailable service once. The first cause gives a shortest path.
  const queue = [...down];
  for (let i = 0; i < queue.length; i++) {
    const dependency = queue[i];
    for (const id of consumers.get(dependency)) {
      if (down.has(id)) continue;
      down.add(id);
      causes.set(id, dependency);
      queue.push(id);
    }
  }
  for (const { source, target, kind } of edges) {
    if (
      kind === "optional" &&
      down.has(target) &&
      !down.has(source) &&
      !causes.has(source)
    )
      causes.set(source, target);
  }
  const services = nodes.map(({ id, name }) => {
    const cause = causes.get(id) ?? null;
    const status = down.has(id)
      ? cause
        ? "failed"
        : "forced"
      : cause
        ? "degraded"
        : "healthy";
    return { id, name, status, cause };
  });
  const degraded = services.filter((s) => s.status === "degraded").length;
  return {
    services,
    failed: down.size,
    degraded,
    healthy: nodes.length - down.size - degraded,
    impact: nodes.length ? (100 * down.size) / nodes.length : 0,
  };
}

export function analyze(graph) {
  return graph.nodes
    .map(({ id, name }) => {
      const { failed, degraded, impact } = simulate(graph, [id]);
      return { id, name, failed, degraded, impact };
    })
    .sort(
      (a, b) =>
        b.failed - a.failed ||
        b.degraded - a.degraded ||
        a.name.localeCompare(b.name),
    );
}
