import { aiTaskImprovementSchema } from "@packages/contract";
import { type z } from "zod";

import { TASK_IMPROVEMENT_TEMPLATE_MESSAGES, TASK_IMPROVEMENT_TITLE_MESSAGES } from "./constants";
import { TaskImprovementTemplate } from "./template";

const template = new TaskImprovementTemplate();

const TITLE_LINE_BREAK_PATTERN = /[\r\n\u2028\u2029]/u;
// Control characters, and the bidi embeddings, overrides and isolates (U+202A–U+202E, U+2066–U+2069) that can make a
// title read differently on the board than it is stored.
const TITLE_CONTROL_PATTERN = /[\p{Cc}\u202A-\u202E\u2066-\u2069]/u;

// The structured output of "Improve task": the contract's proposal (`{ title, description }`, built from the task's own
// title and description schemas), so a valid proposal can be saved as a task (AC-BE-02). Both fields are required, as
// strict structured output needs. The template and title checks are refinements: the provider's JSON schema does not
// carry them, the runtime's validation does, so a broken template or a title that is not one clean line without a full
// stop gets the one repair (AC-BE-03, AC-BE-07, AC-LLM-04). The issue messages are fixed text and go to the model only;
// the trace gets `<field>:custom`.
export const taskImprovementOutputSchema = aiTaskImprovementSchema.shape.proposal.superRefine(
  ({ title, description }, context) => {
    const titleProblem = titleProblemOf(title);
    if (titleProblem) {
      context.addIssue({ code: "custom", path: ["title"], message: TASK_IMPROVEMENT_TITLE_MESSAGES[titleProblem] });
    }

    const check = template.check(description);
    if (check.isValid) return;

    context.addIssue({ code: "custom", path: ["description"], message: TASK_IMPROVEMENT_TEMPLATE_MESSAGES[check.problem] });
  },
);

export type TaskImprovementOutput = z.output<typeof taskImprovementOutputSchema>;

// Runs on the trimmed title (the contract's title schema trims first). The line break check comes before the control
// check because "\n" is a control character too and has its own, clearer message.
function titleProblemOf(title: string): keyof typeof TASK_IMPROVEMENT_TITLE_MESSAGES | undefined {
  if (TITLE_LINE_BREAK_PATTERN.test(title)) return "line-break";
  if (TITLE_CONTROL_PATTERN.test(title)) return "control-character";
  if (title.endsWith(".")) return "full-stop";
  return undefined;
}
