import type { Task } from "@packages/contract";

import {
  AI_DAILY_PLAN_MAX_CONSIDERED_TASKS,
  AI_DAILY_PLAN_MAX_ORDER_ITEMS,
  AI_DAILY_PLAN_MAX_TEXT_LENGTH,
  AI_DAILY_PLAN_MIN_TEXT_LENGTH,
  taskStatusSchema,
} from "@packages/contract";
import { z } from "zod";

import {
  DAILY_PLAN_BLOCKED_IN_ORDER_MESSAGE,
  DAILY_PLAN_MISSING_BLOCKED_MESSAGE,
  DAILY_PLAN_REPEATED_TASK_MESSAGE,
  DAILY_PLAN_UNKNOWN_TASK_MESSAGE,
  DAILY_PLAN_WORKABLE_IN_BLOCKED_MESSAGE,
  dailyPlanOrderLengthMessage,
} from "./constants";

const isBlocked = (task: Pick<Task, "status">): boolean => task.status === taskStatusSchema.enum.blocked;

// The order holds all considered workable tasks when there are at most 10, otherwise exactly 10 (Q-2).
export const expectedOrderLength = (considered: readonly Pick<Task, "status">[]): number =>
  Math.min(AI_DAILY_PLAN_MAX_ORDER_ITEMS, considered.filter((task) => !isBlocked(task)).length);

const textSchema = z.string().trim().min(AI_DAILY_PLAN_MIN_TEXT_LENGTH).max(AI_DAILY_PLAN_MAX_TEXT_LENGTH);

// The model's own output: ids and texts only. It is not part of the contract; the service maps the ids to the saved
// tasks (AC-BE-03). The rules the shape cannot carry are refinements (AC-BE-11, AC-BE-12, AC-BE-13): the provider's
// JSON schema does not carry them, the runtime's validation does, and a broken plan gets the one repair. Messages are
// fixed text and go to the model only; the trace gets `<field>:custom`.
export const createDailyPlanOutputSchema = (considered: readonly Pick<Task, "id" | "status">[]) => {
  const consideredById = new Map(considered.map((task) => [task.id, task]));
  const blockedIds = considered.filter(isBlocked).map(({ id }) => id);

  return z
    .object({
      order: z.array(z.object({ taskId: z.string(), reason: textSchema })).max(AI_DAILY_PLAN_MAX_ORDER_ITEMS),
      blocked: z.array(z.object({ taskId: z.string(), note: textSchema })).max(AI_DAILY_PLAN_MAX_CONSIDERED_TASKS),
    })
    .superRefine(({ order, blocked }, context) => {
      const seen = new Set<string>();

      const check = (section: "order" | "blocked", entries: readonly { taskId: string }[]) => {
        for (const [index, { taskId }] of entries.entries()) {
          const issue = (message: string) =>
            context.addIssue({ code: "custom", path: [section, index, "taskId"], message });

          const task = consideredById.get(taskId);
          if (task === undefined) issue(DAILY_PLAN_UNKNOWN_TASK_MESSAGE);
          else if (seen.has(taskId)) issue(DAILY_PLAN_REPEATED_TASK_MESSAGE);
          else if (section === "order" && isBlocked(task)) issue(DAILY_PLAN_BLOCKED_IN_ORDER_MESSAGE);
          else if (section === "blocked" && !isBlocked(task)) issue(DAILY_PLAN_WORKABLE_IN_BLOCKED_MESSAGE);

          seen.add(taskId);
        }
      };

      check("order", order);
      check("blocked", blocked);

      const listedBlocked = new Set(blocked.map(({ taskId }) => taskId));
      if (blockedIds.some((id) => !listedBlocked.has(id))) {
        context.addIssue({ code: "custom", path: ["blocked"], message: DAILY_PLAN_MISSING_BLOCKED_MESSAGE });
      }

      const expectedLength = expectedOrderLength(considered);
      if (order.length !== expectedLength) {
        context.addIssue({ code: "custom", path: ["order"], message: dailyPlanOrderLengthMessage(expectedLength) });
      }
    });
};

export type DailyPlanOutput = z.output<ReturnType<typeof createDailyPlanOutputSchema>>;
