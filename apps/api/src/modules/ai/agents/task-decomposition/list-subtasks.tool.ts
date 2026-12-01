import type { Task } from "@packages/contract";

import { z } from "zod";

import type { AgentTool } from "../../runtime/runtime.types";

import {
  LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH,
  LIST_SUBTASKS_REPEAT_MESSAGE,
  LIST_SUBTASKS_RESULT_BUDGET,
  LIST_SUBTASKS_TOOL_DESCRIPTION,
  LIST_SUBTASKS_TOOL_NAME,
} from "./constants";

// No arguments: the model cannot choose a task. Any key it sends is dropped by the schema, so nothing it says reaches
// the data the tool reads.
const parameters = z.object({});

interface SubtaskEntry {
  title: string;
  description?: string;
  status: Task["status"];
}

// Cuts by code points, so a character made of two UTF-16 units is never split.
function preview(text: string): string {
  const characters = Array.from(text);

  return characters.length <= LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH
    ? text
    : characters.slice(0, LIST_SUBTASKS_DESCRIPTION_PREVIEW_LENGTH).join("");
}

const fits = (result: object): boolean => JSON.stringify(result).length <= LIST_SUBTASKS_RESULT_BUDGET;

// Titles whole, descriptions as previews. Over the budget: descriptions go first, then subtasks from the end of the
// list; `truncated: true` tells the model the list is not complete or not full.
function buildResult(subtasks: readonly Pick<Task, "title" | "description" | "status">[]): object {
  const previews: SubtaskEntry[] = subtasks.map(({ title, description, status }) => ({
    title,
    description: preview(description),
    status,
  }));

  const wasCut = subtasks.some(({ description }, index) => previews[index]?.description !== description);
  if (!wasCut && fits({ subtasks: previews })) return { subtasks: previews };
  if (fits({ subtasks: previews, truncated: true })) return { subtasks: previews, truncated: true };

  const titlesOnly: SubtaskEntry[] = subtasks.map(({ title, status }) => ({ title, status }));

  while (titlesOnly.length > 0 && !fits({ subtasks: titlesOnly, truncated: true })) titlesOnly.pop();

  return { subtasks: titlesOnly, truncated: true };
}

// The tool reads only what the service gave it: the subtasks of the task being split, read once by the service
// through `TasksService`. Only title, description and status leave it (AC-BE-07); the text is data for the model.
// One tool per run: the list is returned on the first call only, so a repeat (also several calls in one response)
// cannot put the list into the history again. The result is capped (see `buildResult`); the service's duplicate check
// uses the full titles, not this result.
export function createListSubtasksTool(subtasks: readonly Pick<Task, "title" | "description" | "status">[]): AgentTool<typeof parameters> {
  let returned = false;

  return {
    name: LIST_SUBTASKS_TOOL_NAME,
    description: LIST_SUBTASKS_TOOL_DESCRIPTION,
    parameters,
    run: () => {
      if (returned) return Promise.resolve(LIST_SUBTASKS_REPEAT_MESSAGE);

      returned = true;

      return Promise.resolve(buildResult(subtasks));
    },
  };
}
