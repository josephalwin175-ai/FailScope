import React from "react";
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  MarkerType,
  useReactFlow,
  useViewport,
} from "@xyflow/react";
import {
  ShoppingBag,
  Boxes,
  Cloud,
  MousePointer2,
  Plus,
  Minus,
  Scan,
  Undo2,
  Redo2,
  GripVertical,
  ArrowUpRight,
} from "lucide-react";
import { Icon } from "./Hardware.jsx";
import { types } from "../shared/engine.js";
import { templates, fitOptions } from "./data.js";
export function Library({ add, load }) {
  return (
    <aside className="library">
      <h3>Components</h3>
      <p>Click or drag to add a service</p>
      <div className="palette">
        {types.map((type) => (
          <button
            key={type}
            draggable
            onDragStart={(e) =>
              e.dataTransfer.setData("application/service", type)
            }
            onClick={() => add(type)}
          >
            <Icon type={type} />
            {type}
            <GripVertical size={14} />
          </button>
        ))}
      </div>
      <hr />
      <h3>Templates</h3>
      {templates.map((t, i) => {
        const Glyph = [ShoppingBag, Boxes, Cloud][i];
        return (
          <button key={t.name} className="template" onClick={() => load(t)}>
            <Glyph size={16} />
            {t.name}
            <ArrowUpRight size={14} />
          </button>
        );
      })}
    </aside>
  );
}
function ViewTools({ undo, redo, canUndo, canRedo }) {
  const { zoomIn, zoomOut, fitView } = useReactFlow();
  const { zoom } = useViewport();
  return (
    <div className="viewtools">
      <button
        aria-label="Undo"
        title="Undo (Ctrl Z)"
        disabled={!canUndo}
        onClick={undo}
      >
        <Undo2 />
      </button>
      <button
        aria-label="Redo"
        title="Redo (Ctrl Shift Z)"
        disabled={!canRedo}
        onClick={redo}
      >
        <Redo2 />
      </button>
      <em />
      <button aria-label="Zoom out" onClick={() => zoomOut({ duration: 160 })}>
        <Minus />
      </button>
      <span>{Math.round(zoom * 100)}%</span>
      <button aria-label="Zoom in" onClick={() => zoomIn({ duration: 160 })}>
        <Plus />
      </button>
      <em />
      <button
        aria-label="Fit diagram"
        title="Fit diagram"
        onClick={() => fitView({ ...fitOptions, duration: 220 })}
      >
        <Scan />
      </button>
    </div>
  );
}
function Service({ data, selected }) {
  return (
    <div className={"service " + data.status + (selected ? " picked" : "")}>
      <Handle type="target" position={Position.Top} />
      <Icon type={data.type} />
      <div>
        <strong title={data.name}>{data.name}</strong>
        <small>
          {data.status === "healthy"
            ? data.type
            : {
                forced: "Switched off",
                failed: "Failed",
                degraded: "Degraded",
              }[data.status]}
        </small>
      </div>
      <i title={data.status} aria-label={data.status} />
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}
const nodeTypes = { service: Service };
export default function Canvas({
  graph,
  result,
  selected,
  select,
  move,
  connect,
  add,
  onInit,
  tools,
  checkpoint,
}) {
  const nodes = graph.nodes.map((n, i) => ({
    id: n.id,
    type: "service",
    position: n.position,
    selected: selected === n.id,
    data: { ...n, status: result.services[i].status },
  }));
  const edges = graph.edges.map((e) => {
    const id = e.source + ":" + e.target;
    const optional = e.kind === "optional";
    const active = ["failed", "forced"].includes(
      result.services.find((s) => s.id === e.target).status,
    );
    const color =
      selected === id
        ? "#ed5018"
        : active
          ? optional
            ? "#d78b09"
            : "#e34132"
          : optional
            ? "#a29c90"
            : "#747a80";
    return {
      ...e,
      id,
      animated: active && optional,
      ariaLabel:
        graph.nodes.find((n) => n.id === e.source).name +
        " → " +
        graph.nodes.find((n) => n.id === e.target).name +
        " (" +
        e.kind +
        ")",
      interactionWidth: 28,
      style: {
        stroke: color,
        strokeWidth: selected === id ? 3 : active ? 2.5 : 1.8,
        strokeDasharray: optional ? "6 6" : undefined,
      },
      markerEnd: { type: MarkerType.ArrowClosed, color, width: 16, height: 16 },
    };
  });
  return (
    <div
      className="scene"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        const type = e.dataTransfer.getData("application/service");
        if (types.includes(type)) add(type, { x: e.clientX, y: e.clientY });
      }}
    >
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        fitViewOptions={fitOptions}
        minZoom={0.15}
        maxZoom={2}
        onInit={onInit}
        onNodesChange={(changes) => {
          for (const c of changes)
            if (c.type === "position" && c.position) move(c.id, c.position);
        }}
        onNodeClick={(_, n) => select(n.id)}
        onEdgeClick={(_, e) => select(e.id)}
        onPaneClick={() => select(null)}
        onConnect={connect}
        deleteKeyCode={null}
        multiSelectionKeyCode={null}
        onNodeDragStart={checkpoint}
        colorMode="light"
      >
        <Background gap={19} size={1.13} color="#cfcec9" />
        <ViewTools {...tools} />
      </ReactFlow>
      {!nodes.length && (
        <div className="empty">
          <MousePointer2 />
          <h2>Add your first service</h2>
          <p>Pick a component or start with a template.</p>
        </div>
      )}
    </div>
  );
}
