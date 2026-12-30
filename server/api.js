import express from "express";
import { data } from "./data.js";
import { analyze } from "./analytics.js";
export const app = express();
const { days, services, notes } = data;
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.get("/api/services", (req, res) => res.json({ days, services, notes }));
app.get("/api/usage", (req, res) => {
  const { service, from = days[0], to = days.at(-1), q = "" } = req.query;
  if (
    !days.includes(from) ||
    !days.includes(to) ||
    from > to ||
    typeof q !== "string" ||
    (service !== undefined && !services.includes(service))
  )
    return res
      .status(400)
      .json({ error: "Invalid service, search or date range." });
  res.json(analyze(data, { service, from, to, q }));
});
