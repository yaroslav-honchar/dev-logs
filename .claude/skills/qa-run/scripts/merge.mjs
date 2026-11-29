#!/usr/bin/env node
// Merges results-<runner>.json files into run.json. Fails on a step that is unknown, belongs to another runner,
// or is reported by two files, so a runner cannot overwrite another runner's results.
// Usage: node merge.mjs <run folder>
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const folder = process.argv[2];
const runPath = join(folder, 'run.json');
const run = JSON.parse(readFileSync(runPath, 'utf8'));
const stepsById = new Map(run.steps.map((step) => [step.id, step]));
const seen = new Map();
const findings = [];

for (const file of readdirSync(folder).filter((name) => /^results-.+\.json$/.test(name))) {
  const runner = file.slice('results-'.length, -'.json'.length);
  const results = JSON.parse(readFileSync(join(folder, file), 'utf8'));
  for (const result of results.steps ?? []) {
    const step = stepsById.get(result.id);
    if (!step) throw new Error(`${file}: unknown step ${result.id}`);
    if (step.runner !== runner) throw new Error(`${file}: step ${result.id} belongs to runner ${step.runner}`);
    if (seen.has(result.id)) throw new Error(`${file}: step ${result.id} also in ${seen.get(result.id)}`);
    seen.set(result.id, file);
    for (const key of ['status', 'reproduced', 'evidence', 'notes', 'checklist-suspect']) {
      if (key in result) step[key] = result[key];
    }
  }
  findings.push(...(results.findings ?? []));
}

run.findings = findings;
writeFileSync(runPath, `${JSON.stringify(run, null, 2)}\n`);
console.log(`merged ${seen.size} steps, ${findings.length} findings`);
