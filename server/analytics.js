export function summarize(rows) {
  const sum = (k) => rows.reduce((total, r) => total + r[k], 0);
  const requests = sum("requests");
  const latencyCount = rows.filter((r) => r.p95_ms != null).length;
  return {
    requests: rows.length ? requests : null,
    rate: requests ? (100 * sum("errors")) / requests : null,
    cost: rows.some((r) => r.cost_usd != null)
      ? Math.round(sum("cost_usd") * 100) / 100
      : null,
    latency: latencyCount ? sum("p95_ms") / latencyCount : null,
  };
}
export function analyze(
  data,
  { service, q = "", from = data.days[0], to = data.days.at(-1) },
) {
  const services = data.services.filter(
    (s) => (!service || service === s) && s.includes(q.trim().toLowerCase()),
  );
  const days = data.days.filter((d) => d >= from && d <= to);
  const rows = data.rows.filter(
    (r) => services.includes(r.service) && days.includes(r.date),
  );
  const n = Math.min(7, Math.floor(days.length / 2));
  const recent = days.slice(days.length - n),
    prior = days.slice(days.length - 2 * n, days.length - n);
  function compare(group) {
    const a = group.filter((r) => prior.includes(r.date)),
      b = group.filter((r) => recent.includes(r.date));
    return {
      before: summarize(a),
      after: summarize(b),
      complete: n > 0 && a.length === n && b.length === n,
    };
  }
  const alerts = [];
  const breakdown = services.map((service) => {
    const group = rows.filter((r) => r.service === service);
    const { before, after, complete } = compare(group);
    for (const key of ["rate", "latency", "cost", "requests"]) {
      if (!complete || !before[key] || after[key] == null) continue;
      const field = { cost: "cost_usd", latency: "p95_ms" }[key];
      if (field && group.some((r) => r.date >= prior[0] && r[field] == null))
        continue;
      const change = after[key] / before[key] - 1;
      if (
        key === "rate"
          ? after.rate - before.rate >= 0.5
          : key === "requests"
            ? Math.abs(change) >= 0.25
            : change >= 0.25
      )
        alerts.push({
          service,
          key,
          before: before[key],
          after: after[key],
          change,
        });
    }
    return {
      service,
      ...summarize(group),
      days: group.length,
      complete,
      attention: alerts.some((a) => a.service === service),
    };
  });
  alerts.sort(
    (a, b) =>
      Number(b.key === "rate") - Number(a.key === "rate") ||
      Math.abs(b.change) - Math.abs(a.change),
  );
  // Keep the same service/day pairs on both sides of each comparison.
  const left = [],
    right = [];
  for (const r of rows.filter((r) => prior.includes(r.date))) {
    const match = rows.find(
      (b) =>
        b.date === recent[prior.indexOf(r.date)] &&
        b.service === r.service &&
        b.region === r.region,
    );
    if (match) {
      const costMissing = r.cost_usd == null || match.cost_usd == null;
      left.push(costMissing ? { ...r, cost_usd: null } : r);
      right.push(costMissing ? { ...match, cost_usd: null } : match);
    }
  }
  return {
    total: summarize(rows),
    before: summarize(left),
    after: summarize(right),
    n,
    alerts,
    breakdown,
    trend: days.map((date) => {
      const group = rows.filter((r) => r.date === date);
      return {
        date,
        ...summarize(group),
        partial: group.length < services.length,
        incompleteLatency: group.some((r) => r.p95_ms == null),
        incompleteCost: group.some((r) => r.cost_usd == null),
      };
    }),
  };
}
