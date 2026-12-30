import { test, expect } from "vitest";
import request from "supertest";
import { app } from "../server/api.js";
import { data, clean } from "../server/data.js";
import { analyze, summarize } from "../server/analytics.js";

test("normalizes, deduplicates and prefers canonical spelling regardless of conflicting row order", () => {
  const row = data.rows[0];
  const other = { ...row, service: row.service.toUpperCase(), requests: 99 };
  expect(clean([other, row, row]).rows).toEqual([row]);
  expect(clean([other]).rows[0].service).toBe(row.service);
});
test("preserves traffic even if cost or latency is unavailable", () => {
  const a = clean([{ ...data.rows[0], cost_usd: -1, p95_ms: null }]);
  expect(summarize(a.rows)).toMatchObject({
    cost: null,
    latency: null,
    requests: data.rows[0].requests,
  });
});
test("weights error rate by traffic", () => {
  expect(
    summarize([
      { requests: 10, errors: 1 },
      { requests: 990, errors: 0 },
    ]).rate,
  ).toBe(0.1);
});
test("uses matched service days and leaves missing readings as gaps", () => {
  const result = analyze(data, { service: "web-gateway" });
  expect(result.trend[18].requests).toBeNull();
  expect(result.after.requests).toBe(
    result.trend
      .slice(-7)
      .filter((d) => d.date !== "2026-10-26")
      .reduce((s, d) => s + d.requests, 0),
  );
  expect(result.alerts).toEqual([]);
});
test("reconciles source totals and flags both search regressions", () => {
  const result = analyze(data, {});
  expect(data.rows).toHaveLength(239);
  expect(result.total).toMatchObject({ cost: 16713.25, requests: 44229319 });
  expect(result.alerts.map((a) => [a.service, a.key])).toEqual([
    ["search", "rate"],
    ["search", "latency"],
  ]);
});
test("combines inclusive dates, service and case insensitive search", async () => {
  const { body } = await request(app)
    .get("/api/usage?from=2026-10-01&to=2026-10-01&service=auth-api&q=AUTH")
    .expect(200);
  expect(body.total.requests).toBe(179502);
  expect(body.alerts).toEqual([]);
});
test.each([
  "service=unknown",
  "from=2026-10-10&to=2026-10-01",
  "to=bad",
  "q=a&q=b",
])("rejects invalid parameters %s", async (query) => {
  await request(app)
    .get("/api/usage?" + query)
    .expect(400);
});
