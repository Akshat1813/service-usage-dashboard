import { createRoot } from "react-dom/client";
import { useEffect, useState } from "react";
import {
  Activity,
  Search,
  Boxes,
  CalendarDays,
  ChevronDown,
  ArrowUpDown,
  Database,
  RotateCcw,
  Box,
  ArrowDown,
  ArrowUp,
} from "lucide-react";
import { Metrics, Analysis, metrics, fmt, dateLabel } from "./metrics";
import "./style.css";
async function get(path, signal) {
  const r = await fetch("/api/" + path, { signal });
  if (!r.ok) throw Error("Unable to load usage data.");
  return r.json();
}
function Dates({ days, filters, set }) {
  const from = filters.from || days[0],
    to = filters.to || days.at(-1);
  const [a, A] = useState(from),
    [b, B] = useState(to);
  return (
    <details
      className="dates"
      onToggle={(e) => {
        if (e.target.open) {
          A(from);
          B(to);
        }
      }}
    >
      <summary className="control">
        <CalendarDays />
        {dateLabel(from)} – {dateLabel(to)}, {to.slice(0, 4)}
        <ChevronDown />
      </summary>
      <form
        className="panel"
        onSubmit={(e) => {
          e.preventDefault();
          set({ from: a, to: b });
          e.target.parentElement.open = false;
        }}
      >
        <div className="flex gap-2">
          {[7, 14, 30].map((n) => (
            <button
              type="button"
              key={n}
              onClick={(e) => {
                set({ from: days.at(-n), to: days.at(-1) });
                e.target.closest("details").open = false;
              }}
            >
              {n} days
            </button>
          ))}
        </div>
        {["From", "To"].map((label, i) => (
          <label key={label}>
            {label}
            <input
              type="date"
              required
              min={i ? a : days[0]}
              max={days.at(-1)}
              value={i ? b : a}
              onChange={(e) => (i ? B : A)(e.target.value)}
            />
          </label>
        ))}
        <button className="primary">Apply range</button>
      </form>
    </details>
  );
}
function Breakdown({ data, focus }) {
  const [sort, S] = useState("rate"),
    [dir, D] = useState(-1);
  const rows = [...data.breakdown].sort((a, b) =>
    a[sort] == null
      ? 1
      : b[sort] == null
        ? -1
        : dir *
          (typeof a[sort] === "string"
            ? a[sort].localeCompare(b[sort])
            : a[sort] - b[sort]),
  );
  return (
    <article className="panel table" id="services">
      <h2>
        Service breakdown <span className="count">{rows.length}</span>
      </h2>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              {Object.entries({
                service: "Service",
                ...metrics,
                attention: "Status",
              }).map(([k, v]) => {
                const Icon =
                  k !== sort ? ArrowUpDown : dir === 1 ? ArrowUp : ArrowDown;
                return (
                  <th key={k}>
                    <button
                      onClick={() => {
                        D(sort === k ? -dir : k === "service" ? 1 : -1);
                        S(k);
                      }}
                    >
                      {v}
                      <Icon size={13} />
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.service}>
                <td>
                  <button onClick={() => focus(r.service)}>
                    <Box size={16} />
                    {r.service}
                  </button>
                </td>
                {Object.keys(metrics).map((k) => (
                  <td key={k}>{fmt(k, r[k])}</td>
                ))}
                <td>
                  <span
                    className={
                      "badge " +
                      (r.attention ? "bad" : !r.complete ? "neutral" : "good")
                    }
                  >
                    {r.attention
                      ? "Investigate"
                      : !r.complete
                        ? "Limited data"
                        : "Stable"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </article>
  );
}
import { serviceSelection } from "./serviceSelection.js";

function App() {
  const [meta, M] = useState(),
    [data, R] = useState(),
    [filters, F] = useState({}),
    [error, E] = useState(false),
    [active, H] = useState(location.hash || "#overview");
  const set = (x) => F({ ...filters, ...x });
  const focus = (service) => {
    set({ service, q: "" });
    location.hash = "overview";
    window.scrollTo(0, 0);
  };
  useEffect(() => {
    const close = (e) => {
      if (e.type === "click" ? !e.target.closest(".dates") : e.key === "Escape")
        document.querySelector(".dates")?.removeAttribute("open");
    };
    window.onhashchange = () => H(location.hash);
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    get("services")
      .then(M)
      .catch(() => E(true));
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v),
    );
    get("usage?" + params, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) R(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) E(true);
      });
    return () => controller.abort();
  }, [filters]);
  if (error)
    return (
      <div className="quiet">
        Could not load data.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </div>
    );
  if (!meta || !data) return <div className="quiet">Loading dashboard…</div>;
  const selection = serviceSelection(data.breakdown, meta.services.length);
  return (
    <div id="overview">
      <header>
        <div className="wrap bar">
          <div className="logo">
            <span>
              <Activity />
            </span>
            Pulse
          </div>
          <nav>
            {["Overview", "Services", "Data quality"].map((label, i) => {
              const href = ["#overview", "#services", "#quality"][i];
              return (
                <a
                  key={href}
                  className={active === href ? "active" : ""}
                  href={href}
                  onClick={() => {
                    if (href === "#services") set({ service: "", q: "" });
                    if (i === 2) document.querySelector("#quality").open = true;
                  }}
                >
                  {label}
                </a>
              );
            })}
          </nav>
          <div className="stamp">
            Data through {dateLabel(meta.days.at(-1))}, 2026
          </div>
        </div>
      </header>
      <main className="wrap">
        <div className="heading row">
          <h1>{selection.title}</h1>
          <div className="filters">
            {Object.values(filters).some(Boolean) && (
              <button
                title="Reset filters"
                aria-label="Reset filters"
                onClick={() => F({})}
              >
                <RotateCcw size={17} />
              </button>
            )}
            <label className="control">
              <Search />
              <input
                type="search"
                placeholder="Search services..."
                aria-label="Search services"
                value={filters.q || ""}
                onChange={(e) => set({ q: e.target.value, service: "" })}
              />
            </label>
            <label className="control">
              <Boxes />
              <select
                aria-label="Service"
                value={selection.value}
                onChange={(e) => set({ service: e.target.value, q: "" })}
              >
                <option value="">All services</option>
                {selection.summary && (
                  <option value={selection.value} disabled>
                    {selection.summary}
                  </option>
                )}
                {meta.services.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
              <ChevronDown />
            </label>
            <Dates days={meta.days} filters={filters} set={set} />
          </div>
        </div>
        {data.total.requests == null ? (
          <div className="quiet panel">
            No readings match these filters.
            <button className="primary" onClick={() => F({})}>
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <Metrics data={data} />
            <Analysis data={data} focus={focus} />
            <Breakdown data={data} focus={focus} />
          </>
        )}
        <details id="quality" className="panel">
          <summary>
            <Database size={17} />
            Data quality · {meta.notes.length} notes across the dataset
            <ChevronDown size={16} />
          </summary>
          <p>
            Totals include available readings only. Trends compare matched
            readings. Latency is the mean of recorded daily p95 values.
          </p>
          {meta.notes.map((n) => (
            <p key={n.date + n.service}>
              <b>
                {dateLabel(n.date)} · {n.service}
              </b>{" "}
              — {n.message}
            </p>
          ))}
        </details>
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")).render(<App />);
