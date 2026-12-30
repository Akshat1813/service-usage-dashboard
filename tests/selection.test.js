import { expect, test } from "vitest";
import { analyze } from "../server/analytics.js";
import { data } from "../server/data.js";
import { serviceSelection } from "../src/serviceSelection.js";

test.each([
  ["  AUTH ", "auth-api", "Auth API Service Overview", undefined],
  ["api", "__results__", "2 Services Overview", "2 matches"],
  ["xyz", "__results__", "No Matching Services", "No matches"],
  ["", "", "All Services Overview", undefined],
])("heading and dropdown follow search %j", (q, value, title, summary) => {
  const { breakdown } = analyze(data, { q });
  expect(serviceSelection(breakdown, data.services.length)).toEqual({
    value, title, summary,
  });
});
