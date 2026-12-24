export const fitOptions = {
  padding: { top: "32px", bottom: "87px", left: "8%", right: "8%" },
  maxZoom: 1.24,
};
function template(name, rows, links) {
  const nodes = rows.map(([id, type, label, x, y]) => ({
    id,
    type,
    name: label,
    position: { x, y },
  }));
  const edges = links.map(([source, target, kind = "required"]) => ({
    source,
    target,
    kind,
  }));
  return { name, nodes, edges };
}
export const templates = [
  template(
    "E-Commerce",
    [
      ["web", "Frontend", "Storefront", 235, 0],
      ["orders", "Backend", "Order service", 235, 142],
      ["auth", "Auth", "Auth service", 0, 296],
      ["pay", "Payment", "Payments", 235, 296],
      ["mail", "Email", "Email service", 470, 296],
      ["db", "Database", "MongoDB", 118, 450],
    ],
    [
      ["web", "orders"],
      ["orders", "auth"],
      ["orders", "pay"],
      ["orders", "mail", "optional"],
      ["auth", "db"],
      ["pay", "db"],
    ],
  ),
  template(
    "MERN App",
    [
      ["web", "Frontend", "React app", 120, 0],
      ["api", "API", "Express API", 120, 145],
      ["db", "Database", "MongoDB", 0, 310],
      ["cache", "Cache", "Redis", 240, 310],
    ],
    [
      ["web", "api"],
      ["api", "db"],
      ["api", "cache", "optional"],
    ],
  ),
  template(
    "SaaS Platform",
    [
      ["web", "Frontend", "Dashboard", 230, 0],
      ["api", "API", "Gateway", 230, 145],
      ["auth", "Auth", "Identity", 0, 300],
      ["app", "Backend", "Workspace", 230, 300],
      ["store", "Storage", "File store", 460, 300],
      ["sql", "Database", "PostgreSQL", 115, 455],
    ],
    [
      ["web", "api"],
      ["api", "auth"],
      ["api", "app"],
      ["api", "store", "optional"],
      ["auth", "sql"],
      ["app", "sql"],
    ],
  ),
];
export async function request(path = "", method = "GET", body) {
  const response = await fetch("/api/projects" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (response.status === 204) return;
  const data = await response.json().catch(() => null);
  if (!response.ok || !data)
    throw Error(data?.error || "Cannot reach the API. Check the local server.");
  return data;
}
export const percent = (value) => Number(value.toFixed(1)) + "%";
export const roots = (run) =>
  run.result.services
    .filter((s) => run.forced.includes(s.id))
    .map((s) => s.name)
    .join(", ");
