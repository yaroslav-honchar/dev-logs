#!/usr/bin/env node
// Computes the QA verdict from run.json so no agent decides or softens it.
//   NO-GO         a step covering an AC failed and reproduced, or an S1 finding exists
//   NOT-VERIFIED  no criteria, an AC without a passing step, or a covering step BLOCKED / NOT-RUN
//   GO            otherwise
// Usage: node verdict.mjs <run.json>   → prints the verdict and the reasons; exit 0.

import { readFileSync } from 'node:fs';

export function verdict(run) {
  const reasons = [];
  const criteria = run.criteria ?? [];
  const steps = run.steps ?? [];
  const covering = (id) => steps.filter((s) => (s.covers ?? []).includes(id));

  const failed = steps.filter((s) => s.status === 'FAIL' && s.reproduced && (s.covers ?? []).length);
  const s1 = (run.findings ?? []).filter((f) => f.severity === 'S1');
  failed.forEach((s) => reasons.push(`FAIL ${s.id} (covers ${s.covers.join(', ')})`));
  s1.forEach((f) => reasons.push(`S1 finding ${f.id}: ${f.summary}`));
  if (reasons.length) return { verdict: 'NO-GO', reasons };

  if (criteria.length === 0) reasons.push('no acceptance criteria in run.json');
  for (const { id } of criteria) {
    const cs = covering(id);
    if (!cs.some((s) => s.status === 'PASS')) reasons.push(`${id}: no passing step`);
    cs.filter((s) => s.status === 'BLOCKED' || s.status === 'NOT-RUN')
      .forEach((s) => reasons.push(`${id}: ${s.id} is ${s.status}`));
  }
  if (reasons.length) return { verdict: 'NOT-VERIFIED', reasons };
  return { verdict: 'GO', reasons: [] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const result = verdict(JSON.parse(readFileSync(process.argv[2], 'utf8')));
  console.log(result.verdict);
  result.reasons.forEach((r) => console.log(`- ${r}`));
}
