// node bench/summarize.js bench/results/delay0.jsonl bench/results/delay300.jsonl
// Prints markdown tables: median and [min, max] per spec.
const fs = require("fs");

const NAMES = {
  "ui-login": "UI login every test",
  "legacy-seed": "Old helper (seedToken function)",
  "session-seed": "cy.seedToken (cy.session)",
};

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};
const cell = (values) =>
  `${Math.round(median(values))} ms [${Math.min(...values)}, ${Math.max(...values)}] (n=${values.length})`;

for (const file of process.argv.slice(2)) {
  const rows = fs.readFileSync(file, "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const meta = rows.find((r) => r.meta).meta;
  const data = rows.filter((r) => !r.meta);
  const bad = data.filter((r) => r.failed > 0 || r.passed !== 5);
  console.log(`\n### ${meta.label}: login delay ${meta.loginDelayMs} ms, ${meta.runs} runs per spec`);
  if (bad.length) console.log(`WARNING: ${bad.length} runs had failing tests`);
  const specs = Object.keys(NAMES);
  const pick = (spec, fn) => data.filter((r) => r.spec === spec).flatMap(fn);
  const table = [
    ["Per test, all 5 tests", (r) => r.testMs],
    ["First test of a spec", (r) => [r.testMs[0]]],
    ["Tests 2 to 5 of a spec", (r) => r.testMs.slice(1)],
    ["Spec duration (5 tests)", (r) => [r.specDurationMs]],
    ["Whole `cypress run` wall clock", (r) => [r.wallMs]],
  ];
  console.log(`\n| Measure | ${specs.map((s) => NAMES[s]).join(" | ")} |`);
  console.log(`|---|${specs.map(() => "---").join("|")}|`);
  for (const [name, fn] of table) {
    console.log(`| ${name} | ${specs.map((s) => cell(pick(s, fn))).join(" | ")} |`);
  }
}
