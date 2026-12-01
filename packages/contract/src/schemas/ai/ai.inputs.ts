import { z } from "zod";

import { memberIdSchema } from "../member";
import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH, taskIdSchema } from "../task";
import { AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH, AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH } from "./ai.constants";

// Lengths are counted after trimming, so spaces around the text never reach the minimum.
export const aiTaskImprovementInputSchema = z.object({
  title: z.string().trim().min(AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH).max(TASK_MAX_TITLE_LENGTH),
  description: z.string().trim().min(AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH).max(TASK_MAX_DESCRIPTION_LENGTH),
});

// The request carries only the task: the agent reads the saved title and description itself.
export const aiTaskDecompositionInputSchema = z.object({ taskId: taskIdSchema });

// The request names the person the plan is for; the agent reads that person's saved tasks itself.
export const aiDailyPlanInputSchema = z.object({ memberId: memberIdSchema });
