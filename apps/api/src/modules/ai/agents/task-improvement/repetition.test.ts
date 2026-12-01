import { describe, expect, it } from "vitest";

import { TASK_IMPROVEMENT_HEADINGS } from "./constants";
import { TaskImprovementRepetition } from "./repetition";

const repetition = new TaskImprovementRepetition();

const description = (sections: readonly string[], headings: readonly string[] = TASK_IMPROVEMENT_HEADINGS.uk) =>
  headings.map((heading, index) => `${heading}\n${sections[index] ?? "-"}`).join("\n\n");

describe("TaskImprovementRepetition", () => {
  it("finds the v2 near copy: the same sentence as the goal, a step and a criterion", () => {
    const sentence = "Рознести конфіг за features, entities та remote config.";
    const text = description([sentence, `- ${sentence}`, `- ${sentence.toLowerCase()}`, "-", "-"]);

    expect(repetition.repeatedSentences(text)).toEqual(["рознести конфіг за features entities та remote config"]);
  });

  it("finds a sentence repeated inside a longer line of another section", () => {
    const text = description(
      ["Users cannot log in. The password check rejects spaces.", "- The password check rejects spaces!", "-", "-", "-"],
      TASK_IMPROVEMENT_HEADINGS.en,
    );

    expect(repetition.repeatedSentences(text)).toEqual(["the password check rejects spaces"]);
  });

  it("accepts sections that each say something different, empty items and short repeated terms", () => {
    const text = description([
      "Щоб кожна частина конфігу клієнта мала зрозуміле місце і власника.",
      "- Розділити конфіг клієнтської частини\n- Перенести налаштування features у features\n- Перенести налаштування entities у entities",
      "- Налаштування features лежать у features\n- Налаштування entities лежать у entities",
      "-",
      "- Які налаштування належать до remote config?",
    ]);

    expect(repetition.repeatedSentences(text)).toEqual([]);
  });

  it("does not count a sentence repeated within one section", () => {
    const text = description(["-", "- Fix the export\n- Fix the export", "-", "-", "-"], TASK_IMPROVEMENT_HEADINGS.en);

    expect(repetition.repeatedSentences(text)).toEqual([]);
  });
});
