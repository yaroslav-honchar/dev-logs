import { describe, expect, it } from "vitest";

import { TASK_IMPROVEMENT_HEADINGS } from "./constants";
import { TaskImprovementTemplate } from "./template";

const template = new TaskImprovementTemplate();

function description(headings: readonly string[], sections: readonly string[] = ["- item", "- item", "- item", "-"]) {
  return headings.map((heading, index) => `${heading}\n${sections[index] ?? "-"}`).join("\n\n");
}

const [EN_GOAL, EN_STEPS, EN_CRITERIA, EN_NOTES] = TASK_IMPROVEMENT_HEADINGS.en;
const [UK_GOAL, UK_STEPS, UK_CRITERIA, UK_NOTES] = TASK_IMPROVEMENT_HEADINGS.uk;

describe("TaskImprovementTemplate", () => {
  describe("a valid template", () => {
    it("accepts the English headings in order and names the set", () => {
      const text = description(TASK_IMPROVEMENT_HEADINGS.en, [
        "Users cannot log in when the password has a space.",
        "- Accept spaces in the password check",
        "- Login succeeds with a password that contains a space",
        "-",
      ]);

      expect(template.check(text)).toEqual({ isValid: true, language: "en" });
    });

    it("accepts the Ukrainian headings in order and names the set", () => {
      const text = description(TASK_IMPROVEMENT_HEADINGS.uk, [
        "Користувачі не можуть увійти, коли в паролі є пробіл.",
        "- Дозволити пробіли під час перевірки пароля",
        "- Вхід працює з паролем, що містить пробіл",
        "- https://sentry.example.com/issues/4821",
      ]);

      expect(template.check(text)).toEqual({ isValid: true, language: "uk" });
    });

    it("accepts the empty item in every section, CRLF line breaks and spaces around headings", () => {
      const text = TASK_IMPROVEMENT_HEADINGS.en.map((heading) => `  ${heading} \r\n-`).join("\r\n\r\n");

      expect(template.check(text)).toEqual({ isValid: true, language: "en" });
    });

    it("accepts several lines in a section and blank lines before the first heading", () => {
      const text = `\n\n${description(TASK_IMPROVEMENT_HEADINGS.en, ["Line one.\nLine two.", "- a\n- b\n- c", "- a\n\n- b", "-"])}`;

      expect(template.check(text).isValid).toBe(true);
    });
  });

  describe("a broken template", () => {
    it.each([
      ["English", [EN_GOAL, EN_STEPS, EN_NOTES]],
      ["Ukrainian", [UK_GOAL, UK_CRITERIA, UK_NOTES]],
      ["English notes", [EN_GOAL, EN_STEPS, EN_CRITERIA]],
      ["Ukrainian notes", [UK_GOAL, UK_STEPS, UK_CRITERIA]],
    ])("rejects a missing %s section", (_language, headings) => {
      expect(template.check(description(headings))).toEqual({ isValid: false, problem: "missing-or-reordered" });
    });

    it("rejects reordered sections", () => {
      const text = description([EN_GOAL, EN_CRITERIA, EN_STEPS, EN_NOTES]);

      expect(template.check(text)).toEqual({ isValid: false, problem: "missing-or-reordered" });
    });

    it("rejects the notes before the criteria", () => {
      const text = description([UK_GOAL, UK_STEPS, UK_NOTES, UK_CRITERIA]);

      expect(template.check(text)).toEqual({ isValid: false, problem: "missing-or-reordered" });
    });

    it("rejects a repeated section", () => {
      const text = description([UK_GOAL, UK_STEPS, UK_CRITERIA, UK_NOTES, UK_NOTES]);

      expect(template.check(text)).toEqual({ isValid: false, problem: "missing-or-reordered" });
    });

    it("rejects headings from both language sets", () => {
      const text = description([EN_GOAL, UK_STEPS, UK_CRITERIA, UK_NOTES]);

      expect(template.check(text)).toEqual({ isValid: false, problem: "mixed-heading-sets" });
    });

    it("rejects a description without headings, and markdown or colon headings", () => {
      expect(template.check("Just fix the login page, please.")).toEqual({ isValid: false, problem: "no-headings" });
      const markdown = description(TASK_IMPROVEMENT_HEADINGS.en.map((heading) => `## ${heading}`));

      expect(template.check(markdown)).toEqual({ isValid: false, problem: "no-headings" });
      const colons = description(TASK_IMPROVEMENT_HEADINGS.en.map((heading) => `${heading}:`));

      expect(template.check(colons)).toEqual({ isValid: false, problem: "no-headings" });
    });

    it("rejects text before the first heading", () => {
      const text = `Here is the improved task:\n\n${description(TASK_IMPROVEMENT_HEADINGS.en)}`;

      expect(template.check(text)).toEqual({ isValid: false, problem: "text-before-first-heading" });
    });

    it("rejects a section with no line under its heading, the last one included", () => {
      const middle = description(TASK_IMPROVEMENT_HEADINGS.en, ["Why.", "", "- done", "-"]);
      const last = `${description([EN_GOAL, EN_STEPS, EN_CRITERIA])}\n\n${EN_NOTES}\n\n`;

      expect(template.check(middle)).toEqual({ isValid: false, problem: "empty-section" });
      expect(template.check(last)).toEqual({ isValid: false, problem: "empty-section" });
    });
  });
});
