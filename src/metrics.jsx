import { useState } from "react";
import {
  AreaChart,
  Area,
  ResponsiveContainer,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import {
  Activity,
  TriangleAlert,
  DollarSign,
  ArrowUpRight,
  ArrowDownRight,
  Clock3,
  ChevronRight,
  BellRing,
  CheckCircle2,
} from "lucide-react";
export const metrics = {
  requests: "Requests",
  rate: "Error rate",
  cost: "Spend",
  latency: "Avg. daily p95",
};
const colors = { requests: "#6455ed", rate: "#e55942", cost: "#059b86" };
const icons = {
  requests: Activity,
  rate: TriangleAlert,
  cost: DollarSign,
  latency: Clock3,
};
export const fmt = (key, x, short = false) =>
  x == null
    ? "—"
    : key === "rate"
      ? x.toFixed(2) + "%"
      : (key === "cost" ? "$" : "") +
        x.toLocaleString("en-US", {
          notation: short ? "compact" : "standard",
          maximumFractionDigits: short || key === "cost" ? 2 : 0,
          minimumFractionDigits: key === "cost" && !short ? 2 : 0,
        }) +
        (key === "latency" ? " ms" : "");
export const dateLabel = (d) =>
  new Date(d + "T00:00:00Z").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
const keys = Object.keys(colors);
function Graph({ data, k, small = false }) {
  const color = small ? colors[k] : colors.requests;
  const id = small ? k : "main";
  const ticks = data
    .filter(
      (d, i) =>
        i === 0 ||
        i === data.length - 1 ||
        ((i + 1) % 5 === 0 && i < data.length - 3),
    )
    .map((d) => d.date);
  return (
    <ResponsiveContainer width="100%" height="100%" minWidth={0}>
      <AreaChart
        data={data}
        margin={
          small
            ? { top: 4, right: 1, left: 1, bottom: 1 }
            : { top: 10, right: 21, left: 0, bottom: 0 }
        }
      >
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity=".24" />
            <stop offset="100%" stopColor={color} stopOpacity=".015" />
          </linearGradient>
        </defs>
        {!small && (
          <CartesianGrid
            vertical={false}
            stroke="#e4e7ef"
            strokeDasharray="4 4"
          />
        )}
        {!small && (
          <XAxis
            height={40}
            dataKey="date"
            ticks={ticks}
            tickFormatter={dateLabel}
            tickMargin={10}
            axisLine={false}
            tickLine={false}
          />
        )}
        <YAxis
          hide={small}
          domain={small ? ["dataMin", "auto"] : [0, "auto"]}
          tickFormatter={(x) => fmt(k, x, true)}
          axisLine={false}
          tickLine={false}
          width={k === "latency" ? 78 : 56}
          tickMargin={9}
        />
        {!small && (
          <Tooltip
            content={({ active, payload }) => {
              const d = payload?.[0]?.payload;
              return active && d ? (
                <div className="tip">
                  {dateLabel(d.date)}
                  <strong>{fmt(k, d[k])}</strong>
                  {(d.partial ||
                    (k === "cost" && d.incompleteCost) ||
                    (k === "latency" && d.incompleteLatency)) &&
                    "Partial data"}
                </div>
              ) : null;
            }}
          />
        )}
        <Area
          type="monotone"
          dataKey={k}
          stroke={color}
          strokeWidth={small ? 2 : 2.7}
          fill={"url(#" + id + ")"}
          isAnimationActive={false}
          dot={data.length < 3}
          activeDot={small ? false : { r: 5 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
export function Metrics({ data }) {
  return (
    <section className="cards">
      {keys.map((k) => {
        const Icon = icons[k],
          a = data.before[k],
          b = data.after[k],
          up = b >= a,
          Arrow = up ? ArrowUpRight : ArrowDownRight;
        return (
          <article
            key={k}
            className="panel metric"
            style={{ "--accent": colors[k] }}
          >
            <div className="flex items-center gap-2.5 font-medium">
              <span className="icon">
                <Icon size={18} />
              </span>
              {k === "rate"
                ? "Error rate"
                : "Total " + metrics[k].toLowerCase()}
            </div>
            <strong title={fmt(k, data.total[k])}>
              {fmt(k, data.total[k], k === "requests")}
            </strong>
            <div className="spark">
              <Graph data={data.trend} k={k} small />
            </div>
            <div
              className="comparison"
              title="Latest days versus preceding days in range, using matched service readings only"
            >
              {a && b != null ? (
                <>
                  <b className={up === (k === "requests") ? "good" : "bad"}>
                    <Arrow size={14} />
                    {Math.abs((b / a - 1) * 100).toFixed(
                      Math.abs(b / a - 1) < 0.001 ? 2 : 1,
                    )}
                    %
                  </b>
                  Last {data.n}d vs prior {data.n}d
                </>
              ) : (
                "No comparable period"
              )}
            </div>
          </article>
        );
      })}
    </section>
  );
}
export function Analysis({ data, focus }) {
  const [key, setKey] = useState("rate");
  return (
    <section className="analysis">
      <article className="panel chart">
        <div className="row">
          <h2>Usage trends</h2>
          <div className="tabs">
            {[...keys, "latency"].map((k) => (
              <button
                key={k}
                aria-pressed={key === k}
                onClick={() => setKey(k)}
              >
                {k === "latency" ? "Latency" : metrics[k]}
              </button>
            ))}
          </div>
        </div>
        <div className="graph">
          <Graph data={data.trend} k={key} />
        </div>
      </article>
      <article className="panel attention">
        <h2 className="flex items-center gap-2">
          <BellRing size={19} />
          Needs attention <span className="count">{data.alerts.length}</span>
        </h2>
        {data.alerts.map(({ service, key, before, after }, i) => {
          const Icon = icons[key];
          return (
            <button
              key={service + key}
              className="alert"
              onClick={() => {
                focus(service);
                setKey(key);
              }}
            >
              <span className={"icon " + (key === "rate" ? "red" : "amber")}>
                <Icon size={18} />
              </span>
              <span>
                <strong>{service}</strong>
                <span>
                  {key === "latency" ? "Latency (avg. p95)" : metrics[key]}{" "}
                  {after > before ? "rose" : "fell"} from{" "}
                  <b>{fmt(key, before)}</b> to <b>{fmt(key, after)}</b>
                </span>
              </span>
              <ChevronRight size={17} />
            </button>
          );
        })}
        {!data.alerts.length && (
          <div className="quiet">
            <CheckCircle2 />
            {!data.n
              ? "Select at least two days to compare."
              : data.breakdown.some((s) => !s.complete)
                ? "Incomplete readings limit comparisons."
                : "No changes crossed the alert thresholds."}
          </div>
        )}
        {data.n > 0 && (
          <small>
            Last {data.n} days compared with the previous {data.n}
          </small>
        )}
      </article>
    </section>
  );
}
