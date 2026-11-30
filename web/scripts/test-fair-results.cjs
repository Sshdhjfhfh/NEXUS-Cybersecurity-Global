const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { test } = require("node:test");
const ts = require("typescript");
const Module = require("node:module");
const source = path.resolve(__dirname, "../src/lib/fair-results.ts");
const compiled = new Module(source, module);
compiled._compile(ts.transpileModule(fs.readFileSync(source, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2023 } }).outputText, source);
const { latestComparison, severityLabel, severityCounts } = compiled.exports;
test("a repeated baseline never claims an older correction fixed the new run", () => {
  const runs = [{ secured: false, findings: 2 }, { secured: true, findings: 0 }, { secured: false, findings: 2 }];
  const result = latestComparison(runs);
  assert.equal(result.latest, runs[2]);
  assert.equal(result.before, runs[2]);
  assert.equal(result.after, undefined);
  runs.push({ secured: true, findings: 0 });
  assert.equal(latestComparison(runs).after, runs[3]);
});
test("missing baseline cannot produce a before/after comparison", () => {
  assert.equal(latestComparison([]).latest, undefined);
  assert.equal(latestComparison([{ secured: true }]).before, undefined);
});
test("backend severities translate without silently downgrading unknown values", () => {
  assert.deepEqual(["high", "medium", "low", "alta", " CRITICAL ", "unexpected"].map(severityLabel), ["Alta", "Media", "Baja", "Alta", "Crítica", "Sin clasificar"]);
  const counts = severityCounts([{severity:"medium"},{severity:"low"},{severity:"medium"},{severity:"low"},{severity:"unexpected"}]);
  assert.equal(counts.Media,2); assert.equal(counts.Baja,2); assert.equal(counts.Alta,0); assert.equal(counts["Sin clasificar"],1);
});
