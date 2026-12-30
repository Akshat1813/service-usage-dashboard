import { readFileSync } from "node:fs";
export function clean(raw) {
  const notes = [],
    rows = [],
    seen = new Set(),
    keys = new Set();
  // Prefer the canonical spelling when two readings claim the same slot.
  for (const record of [...raw].sort(
    (a, b) =>
      Number(a.service !== a.service.toLowerCase()) -
      Number(b.service !== b.service.toLowerCase()),
  )) {
    const service = record.service.trim().toLowerCase();
    const { date, region } = record;
    const note = (message) => notes.push({ date, service, message });
    const id = JSON.stringify(record);
    if (seen.has(id)) {
      note("Exact duplicate removed.");
      continue;
    }
    seen.add(id);
    const key = [service, date, region].join("/");
    if (keys.has(key)) {
      note(
        "Conflicting " +
          record.service +
          " reading excluded. Kept the lowercase record.",
      );
      continue;
    }
    keys.add(key);
    const row = { ...record, service };
    if (row.cost_usd < 0) {
      row.cost_usd = null;
      note("Negative cost excluded from spend.");
    }
    if (row.p95_ms == null) note("Missing latency excluded from averages.");
    rows.push(row);
  }
  const services = [...new Set(rows.map((r) => r.service))].sort();
  const dates = rows.map((r) => r.date).sort();
  const days = [];
  for (
    let t = Date.parse(dates[0]);
    t <= Date.parse(dates.at(-1));
    t += 86400000
  ) {
    const date = new Date(t).toISOString().slice(0, 10);
    days.push(date);
    for (const service of services)
      if (!rows.some((r) => r.date === date && r.service === service))
        notes.push({ date, service, message: "No reading. Left as a gap." });
  }
  return {
    rows,
    services,
    days,
    notes: notes.sort((a, b) => a.date.localeCompare(b.date)),
  };
}
export const data = clean(
  JSON.parse(readFileSync(new URL("../service-usage.json", import.meta.url))),
);
