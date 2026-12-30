// Use the same response as the charts so a partial search never locks the dropdown.
export function serviceSelection(rows, total) {
  if (rows.length === total) {
    return { value: "", title: "All Services Overview" };
  }
  if (rows.length !== 1) {
    return {
      value: "__results__",
      summary: rows.length ? rows.length + " matches" : "No matches",
      title: rows.length ? rows.length + " Services Overview" : "No Matching Services",
    };
  }
  const value = rows[0].service;
  const name = value
    .split("-")
    .map((word) =>
      word === "api" ? "API" : word[0].toUpperCase() + word.slice(1),
    )
    .join(" ");
  return { value, title: name + " Service Overview" };
}
