import React from "react";
import {
  Activity,
  ChartNoAxesColumn,
  ArrowRight,
  Zap,
  RotateCcw,
  Trash2,
  X,
  History,
  ChevronRight,
} from "lucide-react";
import { percent, roots } from "./data.js";
import { Icon } from "./Hardware.jsx";

export function Inspector({
  graph,
  result,
  selected,
  select,
  change,
  remove,
  toggle,
  report,
  record,
  history,
  rename,
}) {
  const item = graph.nodes.find((n) => n.id === selected);
  const edge = graph.edges.find((e) => e.source + ":" + e.target === selected);
  const service = (id) => result.services.find((s) => s.id === id);
  const current = service(selected);
  const total = graph.nodes.length;
  const score = total ? Math.round((100 * result.healthy) / total) : 0;
  const path = [];
  for (let s = current; s; s = service(s.cause)) path.push(s.name);
  const unavailableRequired =
    current?.status === "failed"
      ? graph.edges
          .filter(
            (e) =>
              e.source === item?.id &&
              e.kind === "required" &&
              ["failed", "forced"].includes(service(e.target)?.status),
          )
          .map((e) => service(e.target).name)
      : [];
  return (
    <aside className="inspector">
      <h3>
        <Activity />
        System health
      </h3>
      <div className="metrics">
        <div className="dial">
          <svg viewBox="0 0 220 120" aria-hidden="true">
            {Array.from({ length: 52 }, (_, i) => {
              const k = total ? (i / 52) * total : 0;
              const tone = !total
                ? "#e5e5df"
                : k < result.healthy
                  ? "#15976b"
                  : k < result.healthy + result.degraded
                    ? "#e49815"
                    : "#e44b35";
              return (
                <path
                  key={i}
                  d="M110 8v17"
                  stroke={tone}
                  strokeWidth="3.5"
                  transform={"rotate(" + (-90 + (i * 180) / 51) + " 110 110)"}
                />
              );
            })}
          </svg>
          <strong>{total ? score + "%" : "—"}</strong>
          <small>
            {total
              ? result.healthy + " of " + total + " healthy"
              : "No services"}
          </small>
        </div>
        <div>
          {["healthy", "degraded", "failed"].map((k) => (
            <div className={"stat " + k} key={k}>
              <i />
              {k}
              <b>{result[k]}</b>
            </div>
          ))}
        </div>
      </div>
      <hr />
      {item || edge ? (
        <section>
          <h3>
            {item ? "Service" : "Dependency"}
            <button
              className="end"
              aria-label="Close inspector"
              onClick={() => select(null)}
            >
              <X />
            </button>
          </h3>
          {item ? (
            <>
              <div className="row">
                <Icon type={item.type} />
                <b>{item.name}</b>
              </div>
              <p>
                {current.status === "forced"
                  ? "Manually disabled"
                  : current.status === "healthy"
                    ? "All dependencies available"
                    : (current.status === "degraded"
                        ? "Optional dependency offline"
                        : "Required dependency offline") +
                      " · " +
                      path.join(" → ")}
              </p>
              {unavailableRequired.length > 1 && (
                <p>
                  Unavailable required dependencies:{" "}
                  {unavailableRequired.join(", ")}
                </p>
              )}
              <button className="wide danger" onClick={() => toggle(item.id)}>
                {current.status === "forced" ? (
                  <>
                    <RotateCcw />
                    Restore service
                  </>
                ) : (
                  <>
                    <Zap />
                    Simulate failure
                  </>
                )}
              </button>
              <button className="wide" onClick={() => rename(item.name)}>
                Rename service
              </button>
            </>
          ) : (
            <>
              <p>
                {service(edge.source).name} depends on{" "}
                {service(edge.target).name}
              </p>
              <div className="kinds" role="group" aria-label="Dependency type">
                {["required", "optional"].map((kind) => (
                  <button
                    key={kind}
                    aria-pressed={edge.kind === kind}
                    onClick={() => {
                      if (kind !== edge.kind) change({ kind });
                    }}
                  >
                    {kind === "required" ? "Required" : "Optional"}
                  </button>
                ))}
              </div>
              <p>
                If {service(edge.target).name} goes offline,{" "}
                {service(edge.source).name}
                {edge.kind === "required"
                  ? " fails too."
                  : " can keep running with reduced functionality."}
              </p>
            </>
          )}
          <button className="wide subtle" onClick={remove}>
            <Trash2 />
            Delete {item ? "service" : "link"}
          </button>
        </section>
      ) : result.failed ? null : (
        <>
          <h3>
            <ChartNoAxesColumn />
            Failure impact
          </h3>
          {report.length ? (
            <>
              <p>
                Each bar shows the share of services that go offline if you
                disable one. Click a row to try it.
              </p>
              {report.map((r) => (
                <button
                  className="risk"
                  key={r.id}
                  onClick={() => toggle(r.id, true)}
                >
                  <span title={r.name}>{r.name}</span>
                  <b>{percent(r.impact)}</b>
                  <div>
                    <div style={{ width: r.impact + "%" }} />
                  </div>
                </button>
              ))}
            </>
          ) : (
            <p>Add a component to analyze risks.</p>
          )}
        </>
      )}
      {result.failed > 0 && (
        <>
          {(item || edge) && <hr />}
          <div className="impact" role="status" aria-live="polite">
            <h3>
              {result.failed} of {total} offline{" "}
              <b>{percent(result.impact)} impact</b>
            </h3>
            {result.degraded > 0 && (
              <p>
                Degraded services still run. They count as neither healthy nor
                offline.
              </p>
            )}
          </div>
          {result.services
            .filter((s) => s.status !== "healthy")
            .map((s) => (
              <button
                key={s.id}
                className={"cause " + s.status}
                onClick={() => select(s.id)}
              >
                <i />
                <span>
                  {s.name}
                  <small>
                    {s.cause
                      ? (s.status === "degraded" ? "Optional" : "Required") +
                        " · " +
                        service(s.cause).name
                      : "Forced outage"}
                  </small>
                </span>
                <ChevronRight />
              </button>
            ))}
          <button className="primary wide" onClick={record}>
            Save scenario
          </button>
          <button className="wide" onClick={history}>
            <History />
            Compare scenarios
          </button>
        </>
      )}
    </aside>
  );
}

export function Modal({ title, close, children }) {
  return (
    <dialog
      open
      ref={(el) => {
        if (el && !el.matches(":modal")) {
          el.close();
          el.showModal();
        }
      }}
      onCancel={close}
    >
      <h2>
        {title}
        <button className="end" aria-label="Close" onClick={close}>
          <X />
        </button>
      </h2>
      {children}
    </dialog>
  );
}
export function Report({ report, total, preview }) {
  return (
    <>
      <p>
        Each run disables just one service. Failed counts include that service.
        Ties are ordered by degradation, then name.
      </p>
      <div className="callout">
        Highest impact · {report[0].name} takes {report[0].failed} of {total}{" "}
        services offline.
      </div>
      <table>
        <thead>
          <tr>
            <th>Service</th>
            <th>Failed</th>
            <th>Degraded</th>
            <th>Impact</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {report.map((r) => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td>
                {r.failed}/{total}
              </td>
              <td>{r.degraded}</td>
              <td>{percent(r.impact)}</td>
              <td>
                <button
                  aria-label={"Preview " + r.name}
                  onClick={() => preview(r.id)}
                >
                  <ArrowRight />
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
function Changes({ before, after }) {
  const describe = (graph) =>
    new Map(
      graph.edges.map((edge) => {
        const name = (id) => graph.nodes.find((n) => n.id === id).name;
        return [
          edge.source + ":" + edge.target,
          {
            label: name(edge.source) + " → " + name(edge.target),
            kind: edge.kind,
          },
        ];
      }),
    );
  const oldLinks = describe(before.graph),
    newLinks = describe(after.graph);
  const keys = [...new Set([...oldLinks.keys(), ...newLinks.keys()])];
  const changed = keys.filter(
    (k) => oldLinks.get(k)?.kind !== newLinks.get(k)?.kind,
  );
  const affected = after.result.services.filter((s) =>
    before.result.services.some((p) => p.id === s.id && p.status !== s.status),
  );
  return (
    <>
      {changed.map((k) => (
        <p key={k}>
          {(newLinks.get(k) || oldLinks.get(k)).label} ·{" "}
          {oldLinks.get(k)?.kind || "absent"} →{" "}
          {newLinks.get(k)?.kind || "removed"}
        </p>
      ))}
      {affected.map((s) => (
        <p key={s.id}>
          {s.name} · {before.result.services.find((p) => p.id === s.id).status}{" "}
          → {s.status}
        </p>
      ))}
    </>
  );
}
export function HistoryPanel({ runs }) {
  const [before, setBefore] = React.useState(1),
    [after, setAfter] = React.useState(0);
  if (!runs.length)
    return <p>Simulate a failure and save a scenario to start a comparison.</p>;
  const a = runs[before],
    b = runs[after];
  const diff = a ? b.result.impact - a.result.impact : 0;
  return (
    <>
      {a ? (
        <>
          <p>Compare saved snapshots. Numbers include forced outages.</p>
          <div className="pair">
            {[
              [before, setBefore, "Before"],
              [after, setAfter, "After"],
            ].map(([value, set, label]) => (
              <label key={label}>
                {label}
                <select value={value} onChange={(e) => set(+e.target.value)}>
                  {runs.map((r, i) => (
                    <option key={r.id} value={i}>
                      #{runs.length - i} · {roots(r)} · v{r.revision}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          {a.id === b.id ? (
            <p>Choose two different snapshots.</p>
          ) : (
            <>
              <table>
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th>Before</th>
                    <th>After</th>
                  </tr>
                </thead>
                <tbody>
                  {["failed", "degraded", "healthy", "impact"].map((k) => (
                    <tr key={k}>
                      <td>{k}</td>
                      {[a, b].map((r) => (
                        <td key={r.id}>
                          {k === "impact" ? percent(r.result[k]) : r.result[k]}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="callout">
                Impact change · {diff > 0 ? "+" : ""}
                {Number(diff.toFixed(1))} percentage points
              </div>
              <Changes before={a} after={b} />
              {JSON.stringify([...a.forced].sort()) !==
                JSON.stringify([...b.forced].sort()) && (
                <p>These runs disable different services.</p>
              )}
            </>
          )}
        </>
      ) : (
        <p>Save one more scenario to compare results.</p>
      )}
      <h3>Latest snapshots</h3>
      {runs.map((r) => (
        <details key={r.id}>
          <summary>
            {roots(r)} · {percent(r.result.impact)} ·{" "}
            {new Date(r.createdAt).toLocaleString()}
          </summary>
          {r.result.services.map((s) => (
            <p key={s.id}>
              {s.name} — {s.status}
              {s.cause
                ? " via " + r.result.services.find((c) => c.id === s.cause).name
                : ""}
            </p>
          ))}
        </details>
      ))}
    </>
  );
}
