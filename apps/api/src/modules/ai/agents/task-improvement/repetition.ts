import { injectable } from "inversify";

import { TASK_IMPROVEMENT_EMPTY_ITEM, TASK_IMPROVEMENT_HEADINGS, TASK_IMPROVEMENT_LIST_MARKER } from "./constants";

// A sentence shorter than this (in words) is not counted: short items such as "Notes" links or a single term may
// legitimately appear in two sections.
const TASK_IMPROVEMENT_REPETITION_MIN_WORDS = 3;

const HEADINGS = new Set<string>(Object.values(TASK_IMPROVEMENT_HEADINGS).flat());
const SENTENCE_END_PATTERN = /(?<=[.!?…])\s+/u;
const NOT_WORD_PATTERN = /[^\p{L}\p{N}\s]/gu;

// The eval script check "no sentence repeated across sections" (prompt v3, task 0006): finds sentences that appear,
// after folding case, punctuation and spaces, in more than one section of a proposed description. Exact repeats only;
// near-identical wording is left to the judge. Not part of the output schema: a repeat is a quality problem, not a
// shape problem, so it never triggers the repair.
@injectable()
export class TaskImprovementRepetition {
  repeatedSentences(description: string): string[] {
    const sectionsBySentence = new Map<string, Set<number>>();

    this.sectionsOf(description).forEach((lines, section) => {
      for (const sentence of lines.flatMap((line) => this.sentencesOf(line))) {
        sectionsBySentence.set(sentence, (sectionsBySentence.get(sentence) ?? new Set()).add(section));
      }
    });

    return [...sectionsBySentence].filter(([, sections]) => sections.size > 1).map(([sentence]) => sentence);
  }

  private sectionsOf(description: string): string[][] {
    return description.split(/\r?\n/).reduce<string[][]>((sections, rawLine) => {
      const line = rawLine.trim();
      if (HEADINGS.has(line)) return [...sections, []];

      sections.at(-1)?.push(line);

      return sections;
    }, []);
  }

  private sentencesOf(line: string): string[] {
    const text = line.startsWith(TASK_IMPROVEMENT_LIST_MARKER) ? line.slice(TASK_IMPROVEMENT_LIST_MARKER.length) : line;
    if (text === "" || text === TASK_IMPROVEMENT_EMPTY_ITEM) return [];

    return text
      .split(SENTENCE_END_PATTERN)
      .map((sentence) => sentence.toLowerCase().replace(NOT_WORD_PATTERN, " ").replace(/\s+/gu, " ").trim())
      .filter((sentence) => sentence.split(" ").length >= TASK_IMPROVEMENT_REPETITION_MIN_WORDS);
  }
}
