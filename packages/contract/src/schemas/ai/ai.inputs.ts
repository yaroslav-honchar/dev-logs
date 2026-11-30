import { z } from "zod";

import { TASK_MAX_DESCRIPTION_LENGTH, TASK_MAX_TITLE_LENGTH } from "../task";
import { AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH, AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH } from "./ai.constants";

// Lengths are counted after trimming, so spaces around the text never reach the minimum.
export const aiTaskImprovementInputSchema = z.object({
  title: z.string().trim().min(AI_TASK_IMPROVEMENT_MIN_TITLE_LENGTH).max(TASK_MAX_TITLE_LENGTH),
  description: z.string().trim().min(AI_TASK_IMPROVEMENT_MIN_DESCRIPTION_LENGTH).max(TASK_MAX_DESCRIPTION_LENGTH),
});
