import type { Task } from "@packages/contract";

import { z } from "zod";

import type { AgentTool } from "../../runtime/runtime.types";

import {
  GET_TASK_LIMIT_MESSAGE,
  GET_TASK_MAX_ID_LENGTH,
  GET_TASK_MAX_READS,
  GET_TASK_REPEAT_MESSAGE,
  GET_TASK_TOOL_DESCRIPTION,
  GET_TASK_TOOL_NAME,
  GET_TASK_UNAVAILABLE_MESSAGE,
} from "./constants";
import { cutText, fitsResultBudget } from "./result-size";
import { computeSignals } from "./signals";

// Any text up to the id length: an id no task has is answered with the fixed text, not rejected, so a made-up id and
// an id of another member look the same (AC-BE-09).
const parameters = z.object({ taskId: z.string().max(GET_TASK_MAX_ID_LENGTH) });

// One of the considered tasks in detail. Anything else (a done task, another member's task, an unknown id, a task
// beyond the first 100) gets the same fixed text with no data. State lives in the tool, which is created per run: the
// first `GET_TASK_MAX_READS` reads that return data are served, later ones get the limit text (Q-6). A task already
// returned in this run gets a fixed text with no data and does not use a read.
export function createGetTaskTool(tasks: readonly Task[], now: Date): AgentTool<typeof parameters> {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const returnedIds = new Set<string>();

  return {
    name: GET_TASK_TOOL_NAME,
    description: GET_TASK_TOOL_DESCRIPTION,
    parameters,
    run: ({ taskId }) => {
      const task = byId.get(taskId);
      if (task === undefined) return Promise.resolve(GET_TASK_UNAVAILABLE_MESSAGE);

      if (returnedIds.has(taskId)) return Promise.resolve(GET_TASK_REPEAT_MESSAGE);
      if (returnedIds.size >= GET_TASK_MAX_READS) return Promise.resolve(GET_TASK_LIMIT_MESSAGE);

      returnedIds.add(taskId);

      return Promise.resolve(buildResult(task, now));
    },
  };
}

// The full description unless the answer is over the budget: then it is cut, halving until it fits.
function buildResult(task: Task, now: Date): object {
  const build = (description: string, isCut: boolean) => ({
    task: {
      id: task.id,
      title: task.title,
      description,
      parentTitle: task.parent?.title ?? null,
      ...computeSignals(task, now),
    },
    ...(isCut ? { truncated: true } : {}),
  });

  let length = Array.from(task.description).length;
  let result = build(task.description, false);

  while (!fitsResultBudget(result) && length > 0) {
    length = Math.floor(length / 2);
    result = build(cutText(task.description, length), true);
  }

  return result;
}
