import { TASK_MAX_ESTIMATE_MINUTES } from "@packages/contract";

// The Jira way: 1w = 5d, 1d = 8h. The minutes per unit are the only place the units are defined.
const MINUTES_PER_UNIT = { w: 2400, d: 480, h: 60, m: 1 } as const;

type EstimateUnit = keyof typeof MINUTES_PER_UNIT;

const UNITS_LARGEST_FIRST = ["w", "d", "h", "m"] as const satisfies readonly EstimateUnit[];

// Whole text: one or more parts of a number written directly before a letter, parts separated by spaces or not at all.
const ESTIMATE_TEXT = /^(?:\d+[a-z]\s*)+$/i;
const ESTIMATE_PART = /(\d+)([a-z])/gi;

export type TaskEstimateParse =
  | { readonly kind: "none" }
  | { readonly kind: "minutes"; readonly minutes: number }
  | { readonly kind: "invalid" };

const NONE: TaskEstimateParse = { kind: "none" };
const INVALID: TaskEstimateParse = { kind: "invalid" };

const isUnit = (letter: string): letter is EstimateUnit => letter in MINUTES_PER_UNIT;

export class TaskEstimate {
  // The text a person typed -> minutes, "no estimate" (empty or only spaces) or invalid. The upper bound is the
  // contract's; the API stays the real check.
  static parse(text: string): TaskEstimateParse {
    const trimmed = text.trim();

    if (trimmed === "") return NONE;
    if (!ESTIMATE_TEXT.test(trimmed)) return INVALID;

    const seen = new Set<EstimateUnit>();
    let minutes = 0;

    for (const [, amount, letter] of trimmed.matchAll(ESTIMATE_PART)) {
      const unit = letter?.toLowerCase();

      if (amount === undefined || unit === undefined || !isUnit(unit) || seen.has(unit)) return INVALID;
      seen.add(unit);
      minutes += Number(amount) * MINUTES_PER_UNIT[unit];
    }

    return minutes < 1 || minutes > TASK_MAX_ESTIMATE_MINUTES ? INVALID : { kind: "minutes", minutes };
  }

  // Minutes -> the largest units first, zero parts left out: "1d 4h". With `withTotal` (the default) a week or day part
  // adds the total in hours: "1d 4h (12h)"; without such a part the total would repeat the text, so it is left out.
  static format(minutes: number, { withTotal = true }: { withTotal?: boolean } = {}): string {
    const parts = UNITS_LARGEST_FIRST.reduce<{ left: number; texts: string[] }>(
      (state, unit) => {
        const count = Math.floor(state.left / MINUTES_PER_UNIT[unit]);

        return {
          left: state.left - count * MINUTES_PER_UNIT[unit],
          texts: count === 0 ? state.texts : [...state.texts, `${count}${unit}`],
        };
      },
      { left: minutes, texts: [] },
    ).texts;
    const text = parts.join(" ");
    const hasLargeUnit = minutes >= MINUTES_PER_UNIT.d;

    return withTotal && hasLargeUnit ? `${text} (${Number((minutes / MINUTES_PER_UNIT.h).toFixed(2))}h)` : text;
  }
}
