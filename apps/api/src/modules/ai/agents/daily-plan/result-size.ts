import { DAILY_PLAN_RESULT_BUDGET } from "./constants";

export const fitsResultBudget = (result: object): boolean => JSON.stringify(result).length <= DAILY_PLAN_RESULT_BUDGET;

// Cuts by code points, so a character made of two UTF-16 units is never split.
export const cutText = (text: string, maxLength: number): string => {
  const characters = Array.from(text);

  return characters.length <= maxLength ? text : characters.slice(0, maxLength).join("");
};
