import { injectable } from "inversify";

import { TASK_IMPROVEMENT_HEADINGS, type TASK_IMPROVEMENT_TEMPLATE_MESSAGES } from "./constants";

export type TaskImprovementLanguage = keyof typeof TASK_IMPROVEMENT_HEADINGS;

export type TaskImprovementTemplateProblem = keyof typeof TASK_IMPROVEMENT_TEMPLATE_MESSAGES;

export type TaskImprovementTemplateCheck =
  | { readonly isValid: true; readonly language: TaskImprovementLanguage }
  | { readonly isValid: false; readonly problem: TaskImprovementTemplateProblem };

interface HeadingLine {
  readonly index: number;
  readonly line: string;
  readonly language: TaskImprovementLanguage;
}

const LANGUAGES = Object.keys(TASK_IMPROVEMENT_HEADINGS) as TaskImprovementLanguage[];

// Checks the shape of a proposed description, not its content: exactly one heading set, its four headings once each and
// in order, nothing before the first heading, at least one line in every section. A heading is a line equal to the
// heading after trimming spaces, so "## Goal" or "Goal:" is not one. Whether the set matches the input's language is
// left to the evals (AC-LLM-03): the output schema does not see the input.
@injectable()
export class TaskImprovementTemplate {
  check(description: string): TaskImprovementTemplateCheck {
    const lines = description.split(/\r?\n/).map((line) => line.trim());
    const headings = this.headingsOf(lines);

    const first = headings[0];
    if (!first) return { isValid: false, problem: "no-headings" };
    if (headings.some((heading) => heading.language !== first.language)) {
      return { isValid: false, problem: "mixed-heading-sets" };
    }
    if (!this.isExpectedOrder(headings, TASK_IMPROVEMENT_HEADINGS[first.language])) {
      return { isValid: false, problem: "missing-or-reordered" };
    }
    if (lines.slice(0, first.index).some((line) => line !== "")) {
      return { isValid: false, problem: "text-before-first-heading" };
    }
    if (this.hasEmptySection(lines, headings)) return { isValid: false, problem: "empty-section" };

    return { isValid: true, language: first.language };
  }

  private headingsOf(lines: readonly string[]): HeadingLine[] {
    return lines.flatMap((line, index) => {
      const language = LANGUAGES.find((candidate) =>
        (TASK_IMPROVEMENT_HEADINGS[candidate] as readonly string[]).includes(line));

      return language ? [{ index, line, language }] : [];
    });
  }

  private isExpectedOrder(headings: readonly HeadingLine[], expected: readonly string[]): boolean {
    return headings.length === expected.length && headings.every((heading, index) => heading.line === expected[index]);
  }

  private hasEmptySection(lines: readonly string[], headings: readonly HeadingLine[]): boolean {
    return headings.some((heading, position) => {
      const end = headings[position + 1]?.index ?? lines.length;
      return lines.slice(heading.index + 1, end).every((line) => line === "");
    });
  }
}
