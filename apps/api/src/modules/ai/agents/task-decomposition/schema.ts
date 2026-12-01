import { aiTaskDecompositionOutcomeSchema } from "@packages/contract";
import { z } from "zod";

import { TASK_DECOMPOSITION_DUPLICATE_MESSAGE } from "./constants";

export const normalizeTitle = (title: string): string => title.trim().toLowerCase();

// The structured output of decomposition: the contract's outcome (so every outcome the agent returns is one the
// contract accepts, and a bad title is invalid output with the one repair, not a 500 at the router), wrapped in an
// object because the provider's strict format takes an object at the root, not a union. The duplicate check is a
// refinement: the provider's JSON schema does not carry it, the runtime's validation does. A proposal whose title
// equals
// (ignoring case and surrounding spaces) an existing subtask's title or an earlier proposal's gets the repair
// (AC-BE-08). The message is fixed text and goes to the model only; the trace gets `<field>:custom`.
export const createTaskDecompositionOutputSchema = (existingTitles: readonly string[]) =>
  z.object({ outcome: aiTaskDecompositionOutcomeSchema }).superRefine(({ outcome }, context) => {
    if (outcome.kind !== "proposals") return;

    const seen = new Set(existingTitles.map(normalizeTitle));

    for (const [index, { title }] of outcome.proposals.entries()) {
      const key = normalizeTitle(title);
      if (seen.has(key)) {
        context.addIssue({ code: "custom", path: ["outcome", "proposals", index, "title"], message: TASK_DECOMPOSITION_DUPLICATE_MESSAGE });
      }

      seen.add(key);
    }
  });

export type TaskDecompositionOutput = z.output<ReturnType<typeof createTaskDecompositionOutputSchema>>;
