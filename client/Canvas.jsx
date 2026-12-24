import React from "react";
import {
  ReactFlow,
  Handle,
  Position,
  Background,
  MarkerType,
  Controls,
} from "@xyflow/react";
import {
  Monitor,
  Server,
  Database,
  Layers,
  Braces,
  HardDrive,
  ShieldCheck,
  Mail,
  CreditCard,
  Plus,
  ShoppingBag,
  Boxes,
  Cloud,
  MousePointer2,
} from "lucide-react";
import { types } from "../shared/engine.js";
import { templates } from "./data.js";
const icons = [
  Monitor,
  Server,
  Database,
  Layers,
  Braces,
  HardDrive,
  ShieldCheck,
  Mail,
  CreditCard,
];
const colors = [
  "#8eafff",
  "#ad95ff",
  "#4cd7a8",
  "#ff967c",
  "#55d5e5",
  "#d797f6",
  "#f9b765",
  "#68c7ff",
  "#f28cc1",
];
export function Icon({ type }) {
  const i = types.indexOf(type),
    Glyph = icons[i];
  return (
    <span className="tile" style={{ "--tint": colors[i] }}>
      <Glyph size={19} />
    </span>
  );
}
export function Library({ add, load }) {
  return (
    <aside className="library">
      <h3>Components</h3>
      <p>Drag onto canvas or click to add</p>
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
            <Plus size={14} />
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
          </button>
        );
      })}
    </aside>
  );
}
function Service({ data, selected }) {
  return (
    <div className={"service " + data.status + (selected ? " picked" : "")}>
      <Handle type="target" position={Position.Top} />
      <Icon type={data.type} />
      <div>
        <strong title={data.name}>{data.name}</strong>
        <small>{data.type}</small>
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
        ? "#b9a3ff"
        : active
          ? optional
            ? "#ffc262"
            : "#ff7384"
          : optional
            ? "#9b8edb"
            : "#7989ac";
    return {
      ...e,
      id,
      animated: active,
      interactionWidth: 28,
      style: {
        stroke: color,
        strokeWidth: selected === id ? 3 : 1.8,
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
        fitViewOptions={{ padding: 0.16, maxZoom: 1.16 }}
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
        colorMode="dark"
      >
        <Background gap={23} size={1.15} color="#303541" />
        <Controls showInteractive={false} />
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
