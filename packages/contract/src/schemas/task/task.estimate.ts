import { z } from "zod";

import { TASK_MAX_ESTIMATE_MINUTES, TASK_MIN_ESTIMATE_MINUTES } from "./task.constants";

// Kept apart from `task.fields.ts`: the constants import the enums from there, so fields cannot import constants.
export const taskEstimateMinutesSchema = z
  .number()
  .int()
  .min(TASK_MIN_ESTIMATE_MINUTES)
  .max(TASK_MAX_ESTIMATE_MINUTES);
