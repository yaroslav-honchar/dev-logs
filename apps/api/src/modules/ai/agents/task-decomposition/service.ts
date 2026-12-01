import type { AiTaskDecomposition, AiTaskDecompositionInput } from "@packages/contract";

import { inject, injectable } from "inversify";

import { TasksService } from "../../../tasks";
import { AiUnavailableError, InvalidAgentOutputError } from "../../ai.errors";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { TASK_DECOMPOSITION_LIMITS, TASK_DECOMPOSITION_MODEL } from "./config";
import { TASK_DECOMPOSITION_AGENT_NAME, TASK_DECOMPOSITION_OUTPUT_NAME } from "./constants";
import { createListSubtasksTool } from "./list-subtasks.tool";
import { TaskDecompositionPrompt } from "./prompt";
import { createTaskDecompositionOutputSchema } from "./schema";

// Decomposition of a top-level task: up to three model calls (the tool, the answer, one repair). The task is loaded
// before any model call, so an unknown task (404) or a subtask (409) costs nothing. Nothing is stored: the outcome and
// its trace exist only in the response (AC-BE-12).
@injectable()
export class TaskDecompositionService {
  constructor(
    @inject(AgentRuntime) private readonly runtime: AgentRuntime,
    @inject(TaskDecompositionPrompt) private readonly prompt: TaskDecompositionPrompt,
    @inject(TasksService) private readonly tasks: TasksService,
  ) {}

  async decompose({ taskId }: AiTaskDecompositionInput): Promise<AiTaskDecomposition> {
    const task = await this.tasks.getTopLevel(taskId);
    // Read once: the duplicate check and the tool use this list, bound here and not chosen by the model.
    const subtasks = await this.tasks.listSubtasks(task.id);

    const result = await this.runtime.run({
      agent: TASK_DECOMPOSITION_AGENT_NAME,
      model: TASK_DECOMPOSITION_MODEL,
      ...this.prompt.build(task),
      output: {
        name: TASK_DECOMPOSITION_OUTPUT_NAME,
        schema: createTaskDecompositionOutputSchema(subtasks.map(({ title }) => title)),
      },
      tools: [createListSubtasksTool(subtasks)],
      limits: TASK_DECOMPOSITION_LIMITS,
    });
    // No partial outcome: a run that ended on a limit gets no answer. The step limit means the model never produced a
    // valid answer (502); the time limit is the provider being too slow (503) (AC-BE-10).
    if (result.status === "completed") return { outcome: result.output.outcome, trace: result.trace };
    if (result.status === "step-limit") throw new InvalidAgentOutputError();
    throw new AiUnavailableError(new Error(`run ended: ${result.status}`));
  }
}
