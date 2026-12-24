import { MongoClient } from "mongodb";
import { createApp } from "./app.js";
const client = new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017",
  { serverSelectionTimeoutMS: 4000 },
);
const port = Number(process.env.PORT || 4310);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "failscope");
  await db.command({ ping: 1 });
  const server = createApp(db).listen(port, "127.0.0.1", () =>
    console.log("FailScope http://127.0.0.1:" + port),
  );
  for (const signal of ["SIGTERM", "SIGINT"])
    process.once(signal, () => server.close(() => client.close()));
} catch {
  console.error(
    "Cannot reach MongoDB. Check MONGODB_URI and the database service.",
  );
  await client.close();
  process.exitCode = 1;
}
