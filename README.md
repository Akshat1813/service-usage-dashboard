# Pulse — service operations

[Open the live dashboard](https://service-usage-dashboard-gamma.vercel.app)

## Deployment

Vercel deploys pushes to `main`. Vite builds the frontend into `dist`. The function in `api/[route].js` passes requests to the same Express app used locally. The deployment includes `service-usage.json` via `vercel.json`. To deploy a separate copy, import the repository into Vercel with the Vite preset and keep the repository root as the project directory. No environment variables are required.

Start with **search**. Between Oct 17–23 and Oct 24–30, its weighted error rate rose from 0.84% to 2.70% and its average daily p95 rose from 331 ms to 1,059 ms. Select either alert to inspect the daily trend. The data shows when the degradation started, but cannot establish its cause.

## Run locally

Use Node.js 24 with npm. From a fresh checkout, run `npm ci && npm run dev` in a shell supporting &&. In Windows PowerShell 5, run `npm.cmd ci` followed by `npm.cmd run dev`.

After setup, **npm run dev** serves the React UI and Express API in one process at http://127.0.0.1:3000. Set PORT to change the port. Restart after editing the JSON or server files.

- `npm test` runs the Vitest and Supertest suite.
- `npm run build` creates the production assets. Run `npm start` to serve them.

## How to read the dashboard

Filters apply together. Presets end on the last day in the file. The table initially sorts by error rate. Click a service name to isolate it or use the reset arrow to clear all filters.

- Requests measure demand. Error rate is total errors divided by total requests, so a small service cannot disproportionately affect the overall rate. Spend sums available nonnegative USD amounts.
- Cards and sparklines cover the selection. Percentage badges show relative changes for the last seven days versus the preceding seven within the selection. Short ranges use two equal windows of up to seven days each, dropping the earliest day if needed. One day has no comparison.
- Comparisons pair readings by service, region and position in the window. Missing readings remove both sides of that pair. Missing cost affects only the spend comparison. Daily charts and totals retain all available readings, so their coverage can differ from the badges.
- Latency is the arithmetic mean of available daily p95 readings. Computing an overall percentile would require the latency distribution.
- An alert fires for an error rate increase of at least 0.5 percentage points, a latency or spend increase of at least 25%, or a traffic change of at least 25% in either direction. Each rule requires complete readings for that metric and a positive baseline. Stable means no rule fired. Limited data indicates missing service days in the comparison or a one-day range.

## Data decisions

`server/data.js` reads service-usage.json once without rewriting it. The file contains 241 rows. After cleanup, 239 service-days remain across eight services, with 44,229,319 requests and $16,713.25 in recorded spend.

| Date in October 2026 | Treatment |
| --- | --- |
| 5 and 15 | Ignore missing media-resize and auth-api latency in latency calculations only. |
| 9 | Omit the −$130.28 search charge from spend pending confirmation that it is a credit. |
| 12 | Count the exact payments-api duplicate once. |
| 19 | Normalize service names to lowercase. Two payment readings conflict for the same day and region. Prefer the already lowercase record and exclude Payments-API. Leave web-gateway missing because its identity cannot be inferred reliably. |

The model assumes one daily region per service in this snapshot. The data quality panel lists all six notes for the full file.

## Code and API

`server/api.js` validates filters and calls `server/analytics.js`. React in `src/main.jsx` manages filters and sorting. `src/metrics.jsx` renders Recharts graphs, cards and alerts.

- GET /api/health checks availability.
- GET /api/services returns service names, calendar days and quality notes.
- GET /api/usage?service=search&from=2026-10-17&to=2026-10-30&q=sea returns totals, daily trends, comparison windows, service summaries and alerts. Parameters are optional. Dates are inclusive, service names are canonical, and q is a case-insensitive substring. Invalid services or dates return HTTP 400.

## One improvement

With more history I would calibrate thresholds per service and weekday, then check them against previous incidents. That would help distinguish normal weekend demand changes from outages.
