import type { z } from "zod";

import { injectable } from "inversify";

import {
  AGENT_FEEDBACK_MAX_ISSUES,
  AGENT_NOTE_ROOT_PATH,
  AGENT_NOTE_SEGMENT_PATTERN,
  AGENT_NOTE_SEPARATOR,
  AGENT_NOTE_UNSAFE_SEGMENT,
} from "./runtime.constants";

// Describes why a value failed its schema, for two readers: the trace (and the logs), and the model.
@injectable()
export class AgentIssueFormatter {
  // Fixed vocabulary only: `<field path>:<issue code>`. Never the issue message, which a schema may build from values.
  note(error: z.ZodError): string {
    return this.issuesOf(error)
      .map((issue) => `${this.path(issue)}:${issue.code}`)
      .join(AGENT_NOTE_SEPARATOR);
  }

  // The schema's own messages, for the model only (a repair call, a rejected tool call).
  feedback(error: z.ZodError): string {
    return this.issuesOf(error)
      .map((issue) => `${this.path(issue)}: ${issue.message}`)
      .join(AGENT_NOTE_SEPARATOR);
  }

  private issuesOf(error: z.ZodError): z.core.$ZodIssue[] {
    return error.issues.slice(0, AGENT_FEEDBACK_MAX_ISSUES);
  }

  private path(issue: z.core.$ZodIssue): string {
    if (issue.path.length === 0) return AGENT_NOTE_ROOT_PATH;

    return issue.path
      .map(String)
      .map((segment) => (AGENT_NOTE_SEGMENT_PATTERN.test(segment) ? segment : AGENT_NOTE_UNSAFE_SEGMENT))
      .join(".");
  }
}
