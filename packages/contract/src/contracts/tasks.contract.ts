import { oc } from "@orpc/contract";
import { z } from "zod";

import {
  taskByIdInputSchema,
  taskCreateInputSchema,
  taskListInputSchema,
  taskPageSchema,
  taskSchema,
  taskUpdateInputSchema,
} from "../schemas/task";
import { notFoundError, validationError } from "./errors";

const taskSubtaskDepthError = { status: 409, message: "A subtask cannot have subtasks" } as const;

export const tasksContract = {
  list: oc
    .route({ method: "GET", path: "/tasks", summary: "List tasks" })
    .errors({ BAD_REQUEST: validationError })
    .input(taskListInputSchema)
    .output(taskPageSchema),

  get: oc
    .route({ method: "GET", path: "/tasks/{id}", inputStructure: "detailed", summary: "Get a task" })
    .errors({ BAD_REQUEST: validationError, NOT_FOUND: notFoundError })
    .input(taskByIdInputSchema)
    .output(taskSchema),

  create: oc
    .route({ method: "POST", path: "/tasks", successStatus: 201, summary: "Create a task or subtask" })
    .errors({ BAD_REQUEST: validationError, NOT_FOUND: notFoundError, SUBTASK_DEPTH: taskSubtaskDepthError })
    .input(taskCreateInputSchema)
    .output(taskSchema),

  update: oc
    .route({ method: "PATCH", path: "/tasks/{id}", inputStructure: "detailed", summary: "Update a task (partial)" })
    .errors({ BAD_REQUEST: validationError, NOT_FOUND: notFoundError })
    .input(taskUpdateInputSchema)
    .output(taskSchema),

  delete: oc
    .route({
      method: "DELETE",
      path: "/tasks/{id}",
      inputStructure: "detailed",
      successStatus: 204,
      summary: "Delete a task and its subtasks",
    })
    .errors({ BAD_REQUEST: validationError, NOT_FOUND: notFoundError })
    .input(taskByIdInputSchema)
    .output(z.void()),
};
