import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  CircleHelp,
  Maximize2,
  Minimize2,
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
import { templates, request, fitOptions } from "./data.js";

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
  const [focus, setFocus] = useState(false);
  const past = useRef([]),
    future = useRef([]);
  function snapshot() {
    return { nodes: graph.nodes, edges: graph.edges, name: graph.name };
  }
  function checkpoint() {
    past.current = [...past.current.slice(-39), snapshot()];
    future.current = [];
  }
  function travel(from, to) {
    if (!from.current.length) return;
    to.current.push(snapshot());
    const diagram = from.current.pop();
    setGraph({ ...graph, ...diagram });
    setForced((ids) =>
      ids.filter((id) => diagram.nodes.some((n) => n.id === id)),
    );
    select(null);
    setDirty(true);
  }
  const tools = {
    undo: () => travel(past, future),
    redo: () => travel(future, past),
    canUndo: !!past.current.length,
    canRedo: !!future.current.length,
  };
  useEffect(() => {
    function keys(e) {
      if (busy || modal) return;
      if (e.key === "Escape") {
        select(null);
        setFocus(false);
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) tools.redo();
        else tools.undo();
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  useEffect(() => {
    if (flow.current)
      requestAnimationFrame(() =>
        flow.current?.fitView({ ...fitOptions, duration: 180 }),
      );
  }, [focus]);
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
    checkpoint();
    setGraph((g) => ({ ...g, ...patch }));
    setDirty(true);
  }
  function load(project, approved = false) {
    if (dirty && !approved)
      return setModal({
        title: "Discard changes?",
        question:
          "The current diagram has unsaved edits. Opening another diagram will discard them.",
        confirm: () => load(project, true),
        action: "Discard changes",
      });
    past.current = [];
    future.current = [];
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
    setFocus(false);
    select(id);
    if (!point)
      setTimeout(
        () => flow.current.fitView({ ...fitOptions, duration: 240 }),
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
  function rename(serviceName) {
    setModal({
      title: serviceName ? "Rename service" : "Rename project",
      initial: serviceName || graph.name,
      submit: (name) => {
        setModal(null);
        if (serviceName) change({ name });
        else update({ name });
      },
    });
  }
  return (
    <>
      <div className={focus ? "workspace focus" : "workspace"} inert={busy}>
        <header>
          <div className="brand">
            <img src="/scope.svg" alt="" />
            FailScope
          </div>
          <button className="project" onClick={projects}>
            <FolderOpen />
            {graph.name}
            <ChevronDown />
          </button>
          <button aria-label="Rename project" onClick={() => rename()}>
            <Pencil />
          </button>
          <small className="saved">
            {dirty ? "Unsaved changes" : graph._id ? "Saved" : "New diagram"}
          </small>
          <div className="actions">
            <button
              title="Quick guide"
              aria-label="Quick guide"
              onClick={() => setModal({ title: "Quick guide", help: true })}
            >
              <CircleHelp />
            </button>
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
            Service map{" "}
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
            <button
              title={focus ? "Show panels" : "Focus mode"}
              aria-label={focus ? "Show panels" : "Focus mode"}
              onClick={() => setFocus(!focus)}
            >
              {focus ? <Minimize2 /> : <Maximize2 />}
            </button>
          </div>
          <Canvas
            key={version}
            tools={tools}
            checkpoint={checkpoint}
            {...{
              graph,
              result,
              selected,
              select: (id) => {
                select(id);
                if (id) setFocus(false);
              },
              move,
              connect,
              add,
            }}
            onInit={(instance) => (flow.current = instance)}
          />
          <footer>
            <span className="line" />
            Required
            <span className="line dash" />
            Optional
            <span className="end">
              <MousePointer2 />
              Click a line to edit its dependency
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
            rename,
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
          {modal.question && (
            <>
              <p>{modal.question}</p>
              <div className="pair">
                <button className="outlined" onClick={() => setModal(null)}>
                  Cancel
                </button>
                <button className="danger" onClick={modal.confirm}>
                  {modal.action}
                </button>
              </div>
            </>
          )}
          {modal.submit && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const value = e.currentTarget.elements.label.value.trim();
                if (value) modal.submit(value);
              }}
            >
              <input
                aria-label="Name"
                autoFocus
                name="label"
                required
                pattern=".*[^ ].*"
                maxLength={48}
                defaultValue={modal.initial}
                onFocus={(e) => e.target.select()}
              />
              <button className="wide primary">Apply name</button>
            </form>
          )}
          {modal.help && (
            <div className="guide">
              <h3>01 · Map a dependency</h3>
              <p>
                Drag from a consumer’s bottom port to the top of the service it
                needs. Select the arrow to switch between required and optional.
              </p>
              <h3>02 · Simulate an outage</h3>
              <p>
                Select a node and choose Simulate failure. Disable a second node
                to combine outages. Analyze ranks isolated failures. Preview
                replaces the active outage.
              </p>
              <h3>03 · Compare changes</h3>
              <p>
                Save a scenario, change a link and save another scenario.
                History shows how service states and impact changed.
              </p>
              <h3>Keyboard</h3>
              <p>
                Ctrl / ⌘ Z undoes a diagram edit. Add Shift to redo. Escape
                clears the selection and leaves focus mode.
              </p>
            </div>
          )}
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
                      setModal({
                        title: "Delete project?",
                        question:
                          "Delete " +
                          p.name +
                          " and its saved scenarios? This cannot be undone.",
                        action: "Delete project",
                        confirm: () =>
                          work(async () => {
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
                          }),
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
