import type { AiTaskImprovement, AiTaskImprovementInput } from "@packages/contract";

import { inject, injectable } from "inversify";

import { AiUnavailableError } from "../../ai.errors";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { TASK_IMPROVEMENT_LIMITS, TASK_IMPROVEMENT_MODEL } from "./config";
import { TASK_IMPROVEMENT_AGENT_NAME, TASK_IMPROVEMENT_OUTPUT_NAME } from "./constants";
import { TaskImprovementPrompt } from "./prompt";
import { taskImprovementOutputSchema } from "./schema";

// "Improve task": one model call without tools (a second only to repair invalid output). Nothing is stored: the
// proposal and its trace exist only in the response (AC-BE-12).
@injectable()
export class TaskImprovementService {
  constructor(
    @inject(AgentRuntime) private readonly runtime: AgentRuntime,
    @inject(TaskImprovementPrompt) private readonly prompt: TaskImprovementPrompt,
  ) {}

  async improve(task: AiTaskImprovementInput): Promise<AiTaskImprovement> {
    const result = await this.runtime.run({
      agent: TASK_IMPROVEMENT_AGENT_NAME,
      model: TASK_IMPROVEMENT_MODEL,
      ...this.prompt.build(task),
      output: { name: TASK_IMPROVEMENT_OUTPUT_NAME, schema: taskImprovementOutputSchema },
      limits: TASK_IMPROVEMENT_LIMITS,
    });
    // This feature has no partial result: a run that ended on a limit without a valid proposal is "AI unavailable".
    if (result.status !== "completed") throw new AiUnavailableError(new Error(`run ended: ${result.status}`));
    return { proposal: result.output, trace: result.trace };
  }
}
