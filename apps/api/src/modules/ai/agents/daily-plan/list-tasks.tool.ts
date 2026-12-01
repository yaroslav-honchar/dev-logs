import type { Task } from "@packages/contract";

import { z } from "zod";

import type { AgentTool } from "../../runtime/runtime.types";

import {
  LIST_TASKS_DESCRIPTION_PREVIEW_LENGTH,
  LIST_TASKS_FALLBACK_TITLE_LENGTH,
  LIST_TASKS_PAGE_SIZE,
  LIST_TASKS_TOOL_DESCRIPTION,
  LIST_TASKS_TOOL_NAME,
  listTasksRepeatMessage,
} from "./constants";
import { cutText, fitsResultBudget } from "./result-size";
import { computeSignals } from "./signals";

// The page number is the only argument: any other key the model sends (a member, a status, a search text, a page
// size) is dropped by the schema, so nothing it says can widen or change the set (AC-BE-07, AC-BE-08).
const parameters = z.object({ page: z.number().int().min(1).default(1) });

// The tool reads only what the service gave it: the person's considered open tasks, already in the fixed order
// (priority, then the longest since the last update). Each page is a slice of that list, so every task is on exactly
// one page and the order is the same on every run. State lives in the tool, which is created per run: each page
// number is served once, a repeat gets a fixed text with no data (so at most 5 results of the considered 100 tasks).
export function createListTasksTool(tasks: readonly Task[], now: Date): AgentTool<typeof parameters> {
  const servedPages = new Set<number>();

  return {
    name: LIST_TASKS_TOOL_NAME,
    description: LIST_TASKS_TOOL_DESCRIPTION,
    parameters,
    run: ({ page }) => {
      if (servedPages.has(page)) return Promise.resolve(listTasksRepeatMessage(page));

      servedPages.add(page);

      const start = (page - 1) * LIST_TASKS_PAGE_SIZE;
      const end = start + LIST_TASKS_PAGE_SIZE;
      const entries = tasks.slice(start, end).map((task) => ({
        id: task.id,
        title: task.title,
        description: cutText(task.description, LIST_TASKS_DESCRIPTION_PREVIEW_LENGTH),
        ...computeSignals(task, now),
      }));
      const result = { page, tasks: entries, hasMore: tasks.length > end };
      if (fitsResultBudget(result)) return Promise.resolve(result);

      // Over the budget: the previews go, the titles and signals stay; if that is still too much (a page of titles
      // made of characters JSON escapes), the titles are cut too. A task is never dropped from its page.
      const withoutPreviews = entries.map(({ description: _description, ...entry }) => entry);
      const shortTitles = withoutPreviews.map((entry) => ({
        ...entry,
        title: cutText(entry.title, LIST_TASKS_FALLBACK_TITLE_LENGTH),
      }));
      const lean = { ...result, tasks: withoutPreviews, truncated: true };

      return Promise.resolve(fitsResultBudget(lean) ? lean : { ...lean, tasks: shortTitles });
    },
  };
}
