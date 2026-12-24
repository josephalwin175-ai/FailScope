import express from "express";
import { ObjectId } from "mongodb";
import { ZodError } from "zod";
import { project, revision, scenario } from "./schema.js";
import { analyze, simulate } from "../shared/engine.js";

function reject(status, message) {
  throw Object.assign(new Error(message), { status });
}
export function createApp(db) {
  const app = express();
  const projects = db.collection("projects");
  app.use(express.json({ limit: "128kb" }));
  const api = express.Router();
  app.use("/api", api);
  api.get("/projects", async (req, res) => {
    res.json(
      await projects
        .find({}, { projection: { name: 1, updatedAt: 1 } })
        .sort({ updatedAt: -1 })
        .toArray(),
    );
  });
  api.post("/projects", async (req, res) => {
    const doc = {
      ...project.parse(req.body),
      revision: 0,
      updatedAt: new Date(),
    };
    const { insertedId } = await projects.insertOne({ ...doc, history: [] });
    res.status(201).json({ ...doc, _id: insertedId });
  });
  api.param("id", async (req, res, next, id) => {
    if (!ObjectId.isValid(id)) reject(400, "Invalid project ID");
    const doc = await projects.findOne(
      { _id: new ObjectId(id) },
      { projection: { history: 0 } },
    );
    if (!doc) reject(404, "Project not found");
    req.project = doc;
    next();
  });
  const path = "/projects/:id";
  const conflict = () =>
    reject(409, "Project changed in another window. Reopen it before saving.");
  api.get(path, (req, res) => res.json(req.project));
  api.put(path, async (req, res) => {
    const data = project.parse(req.body);
    const saved = await projects.findOneAndUpdate(
      { _id: req.project._id, revision: revision.parse(req.body.revision) },
      { $set: { ...data, updatedAt: new Date() }, $inc: { revision: 1 } },
      { returnDocument: "after", projection: { history: 0 } },
    );
    if (!saved) conflict();
    res.json(saved);
  });
  api.delete(path, async (req, res) => {
    await projects.deleteOne({ _id: req.project._id });
    res.sendStatus(204);
  });
  api.post(path + "/analyze", (req, res) => res.json(analyze(req.project)));
  api.post(path + "/simulate", async (req, res) => {
    const { forced, revision } = scenario.parse(req.body);
    const { _id, name, nodes, edges } = req.project;
    if (revision !== req.project.revision) conflict();
    if (
      new Set(forced).size !== forced.length ||
      forced.some((id) => !nodes.some((n) => n.id === id))
    )
      reject(400, "Choose distinct services in this project");
    const run = {
      id: new ObjectId().toString(),
      createdAt: new Date(),
      revision,
      forced,
      graph: { name, nodes, edges },
      result: simulate(req.project, forced),
    };
    const update = await projects.updateOne(
      { _id, revision },
      { $push: { history: { $each: [run], $slice: -20 } } },
    );
    if (!update.matchedCount) conflict();
    res.status(201).json(run);
  });
  api.get(path + "/history", async (req, res) => {
    const doc = await projects.findOne(
      { _id: req.project._id },
      { projection: { history: 1 } },
    );
    res.json(doc?.history.reverse() ?? []);
  });
  api.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use(express.static("dist"));
  app.use((err, req, res, next) => {
    if (err instanceof ZodError) {
      const issue = err.issues[0];
      return res
        .status(400)
        .json({
          error: [issue.path.join("."), issue.message]
            .filter(Boolean)
            .join(" — "),
        });
    }
    if (err.type === "entity.parse.failed")
      return res.status(400).json({ error: "Invalid JSON" });
    if (err.status >= 400 && err.status < 500)
      return res.status(err.status).json({ error: err.message });
    console.error(err.name);
    res
      .status(500)
      .json({ error: "Storage unavailable. Check MongoDB and retry." });
  });
  return app;
}
