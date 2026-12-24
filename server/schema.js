import { z } from "zod";
import { types } from "../shared/engine.js";
const id = z.string().regex(/^[a-zA-Z0-9_-]{1,50}$/);
const label = z.string().trim().min(1).max(48);
const coordinate = z.number().min(-100000).max(100000);
const node = z.object({
  id,
  name: label,
  type: z.enum(types),
  position: z.object({ x: coordinate, y: coordinate }),
});
const edge = z.object({
  source: id,
  target: id,
  kind: z.enum(["required", "optional"]),
});
export const project = z
  .object({
    name: label,
    nodes: z.array(node).max(60),
    edges: z.array(edge).max(180),
  })
  .superRefine(({ nodes, edges }, ctx) => {
    const issue = (message) => ctx.addIssue({ code: "custom", message });
    const ids = new Set(nodes.map((n) => n.id));
    if (ids.size !== nodes.length) issue("Duplicate service identifier");
    if (new Set(nodes.map((n) => n.name.toLowerCase())).size !== nodes.length)
      issue("Service names must be unique");
    const seen = new Set();
    for (const { source, target } of edges) {
      if (source === target || !ids.has(source) || !ids.has(target))
        issue("Choose two different existing services");
      const key = source + ":" + target;
      if (seen.has(key)) issue("Dependency already exists");
      seen.add(key);
    }
  });
export const revision = z.number().int().nonnegative();
export const scenario = z.object({
  forced: z.array(id).min(1).max(60),
  revision,
});
