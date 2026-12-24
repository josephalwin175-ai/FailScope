import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  FolderOpen,
  History,
  Save,
  Plus,
  ChevronDown,
  RotateCcw,
  Trash2,
  Pencil,
  Workflow,
  ScanSearch,
  MousePointer2,
} from "lucide-react";
import "@fontsource-variable/inter";
import "@xyflow/react/dist/style.css";
import "./style.css";
import { simulate, analyze } from "../shared/engine.js";
import Canvas, { Library } from "./Canvas.jsx";
import { Inspector, Modal, Report, HistoryPanel } from "./Panels.jsx";
import { templates, request } from "./data.js";

function App() {
  const [graph, setGraph] = useState(templates[0]);
  const [dirty, setDirty] = useState(false);
  const [forced, setForced] = useState([]);
  const [selected, select] = useState(null);
  const [modal, setModal] = useState(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState(0);
  const flow = useRef(),
    timer = useRef();
  const result = simulate(graph, forced);
  const report = analyze(graph);
  function notify(msg) {
    setMessage(msg);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMessage(""), 4200);
  }
  useEffect(() => {
    function prevent(e) {
      if (dirty) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", prevent);
    return () => window.removeEventListener("beforeunload", prevent);
  }, [dirty]);
  function update(patch) {
    setGraph((g) => ({ ...g, ...patch }));
    setDirty(true);
  }
  function load(project) {
    if (dirty && !confirm("Discard unsaved diagram changes?")) return;
    setGraph(project);
    setDirty(false);
    select(null);
    setForced([]);
    setModal(null);
    setVersion((v) => v + 1);
  }
  function add(type, point) {
    if (graph.nodes.length >= 60) return notify("Limit of 60 services reached");
    let name = type,
      count = 1;
    while (graph.nodes.some((n) => n.name.toLowerCase() === name.toLowerCase()))
      name = type + " " + ++count;
    const bounds = document.querySelector(".scene").getBoundingClientRect();
    const pos = flow.current.screenToFlowPosition(
      point || {
        x: bounds.left + bounds.width / 2,
        y: bounds.top + bounds.height / 2,
      },
    );
    const position = { x: pos.x - 94, y: pos.y - 34 };
    if (!point)
      while (
        graph.nodes.some(
          (n) =>
            Math.abs(n.position.x - position.x) < 194 &&
            Math.abs(n.position.y - position.y) < 80,
        )
      )
        position.y += 98;
    const id = crypto.randomUUID();
    update({ nodes: [...graph.nodes, { id, name, type, position }] });
    select(id);
    if (!point)
      setTimeout(
        () =>
          flow.current.fitView({ padding: 0.16, maxZoom: 1.16, duration: 240 }),
        80,
      );
  }
  function move(id, position) {
    setGraph((g) => ({
      ...g,
      nodes: g.nodes.map((n) => (n.id === id ? { ...n, position } : n)),
    }));
    setDirty(true);
  }
  function connect({ source, target }) {
    if (source === target) return notify("Select a different service");
    if (graph.edges.some((e) => e.source === source && e.target === target))
      return notify("Dependency already exists");
    if (graph.edges.length >= 180) return notify("Limit of 180 links reached");
    update({ edges: [...graph.edges, { source, target, kind: "required" }] });
    select(source + ":" + target);
  }
  function change(patch) {
    if (
      patch.name &&
      (patch.name.length > 48 ||
        graph.nodes.some(
          (n) =>
            n.id !== selected &&
            n.name.toLowerCase() === patch.name.toLowerCase(),
        ))
    )
      return notify("Use a unique name up to 48 characters");
    if (patch.kind)
      update({
        edges: graph.edges.map((e) =>
          e.source + ":" + e.target === selected ? { ...e, ...patch } : e,
        ),
      });
    else
      update({
        nodes: graph.nodes.map((n) =>
          n.id === selected ? { ...n, ...patch } : n,
        ),
      });
  }
  function remove() {
    update({
      nodes: graph.nodes.filter((n) => n.id !== selected),
      edges: graph.edges.filter(
        (e) =>
          ![e.source, e.target, e.source + ":" + e.target].includes(selected),
      ),
    });
    setForced(forced.filter((id) => id !== selected));
    select(null);
  }
  function toggle(id, solo = false) {
    setForced(
      solo
        ? [id]
        : forced.includes(id)
          ? forced.filter((f) => f !== id)
          : [...forced, id],
    );
    setModal(null);
    select(null);
  }
  async function work(fn) {
    if (busy) return;
    setBusy(true);
    try {
      await fn();
    } catch (error) {
      setModal(null);
      notify(error.message);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    if (graph._id && !dirty) return graph;
    const saved = await request(
      graph._id ? "/" + graph._id : "",
      graph._id ? "PUT" : "POST",
      graph,
    );
    setGraph(saved);
    setDirty(false);
    return saved;
  }
  const projects = () =>
    work(async () => setModal({ title: "Projects", list: await request() }));
  const history = () =>
    work(async () =>
      setModal({
        title: "Scenario history",
        runs: graph._id ? await request("/" + graph._id + "/history") : [],
      }),
    );
  const record = () =>
    work(async () => {
      const doc = await save();
      await request("/" + doc._id + "/simulate", "POST", {
        forced,
        revision: doc.revision,
      });
      notify("Diagram and scenario saved");
    });
  const rename = () => {
    const name = prompt("Project name", graph.name)?.trim();
    if (name && name.length <= 48) update({ name });
    else if (name) notify("Use up to 48 characters");
  };
  return (
    <>
      <div className="workspace" inert={busy}>
        <header>
          <div className="brand">
            <ScanLine />
            FailScope
          </div>
          <button className="project" onClick={projects}>
            <FolderOpen />
            {graph.name}
            <ChevronDown />
          </button>
          <button aria-label="Rename project" onClick={rename}>
            <Pencil />
          </button>
          <small className="saved">
            {dirty ? "Unsaved changes" : graph._id ? "Saved" : "New diagram"}
          </small>
          <div className="actions">
            <button
              onClick={() => load({ name: "Untitled", nodes: [], edges: [] })}
            >
              <Plus />
              New
            </button>
            <button onClick={history}>
              <History />
              History
            </button>
            <button
              className="outlined"
              onClick={() =>
                work(async () => {
                  await save();
                  notify("Project saved");
                })
              }
            >
              <Save />
              Save
            </button>
            <button
              className="primary"
              disabled={!report.length}
              onClick={() =>
                setModal({ title: "Architecture risk report", report })
              }
            >
              <ScanSearch />
              Analyze
            </button>
          </div>
        </header>
        <Library add={add} load={load} />
        <main>
          <div className="bar">
            <Workflow />
            Architecture{" "}
            <small>
              {graph.nodes.length} services · {graph.edges.length} links
            </small>
            <button
              className="end"
              disabled={!forced.length}
              onClick={() => {
                setForced([]);
                select(null);
              }}
            >
              <RotateCcw />
              Reset failures
            </button>
          </div>
          <Canvas
            key={version}
            {...{ graph, result, selected, select, move, connect, add }}
            onInit={(instance) => (flow.current = instance)}
          />
          <footer>
            <span className="line" />
            Required
            <span className="line dash" />
            Optional
            <span className="end">
              <MousePointer2 />
              Drag bottom port to top port
            </span>
          </footer>
        </main>
        <Inspector
          {...{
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
          }}
        />
      </div>
      {message && <div role="status">{message}</div>}
      {modal && (
        <Modal title={modal.title} close={() => setModal(null)}>
          {modal.report && (
            <Report
              report={report}
              total={graph.nodes.length}
              preview={(id) => toggle(id, true)}
            />
          )}
          {modal.runs && <HistoryPanel runs={modal.runs} />}
          {modal.list && (
            <>
              {!modal.list.length && (
                <p>Save your first project to reopen it here.</p>
              )}
              {modal.list.map((p) => (
                <div className="row" key={p._id}>
                  <button
                    onClick={() =>
                      work(async () => load(await request("/" + p._id)))
                    }
                  >
                    <FolderOpen />
                    {p.name}
                  </button>
                  <button
                    className="end"
                    aria-label={"Delete " + p.name}
                    onClick={() =>
                      work(async () => {
                        if (
                          !confirm(
                            "Delete this project and its scenario history?",
                          )
                        )
                          return;
                        await request("/" + p._id, "DELETE");
                        if (p._id === graph._id) {
                          setGraph({
                            name: graph.name,
                            nodes: graph.nodes,
                            edges: graph.edges,
                          });
                          setDirty(true);
                        }
                        setModal({
                          ...modal,
                          list: modal.list.filter((d) => d._id !== p._id),
                        });
                      })
                    }
                  >
                    <Trash2 />
                  </button>
                </div>
              ))}
            </>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.querySelector("#root")).render(<App />);
