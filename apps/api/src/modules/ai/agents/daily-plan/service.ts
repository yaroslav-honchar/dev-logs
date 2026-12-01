import type { AiDailyPlanInput, AiDailyPlanResult, AiDailyPlanTask, Task } from "@packages/contract";

import {
  AI_DAILY_PLAN_MAX_CONSIDERED_TASKS,
  aiDailyPlanStatusSchema,
  taskStatusSchema,
} from "@packages/contract";
import { inject, injectable } from "inversify";

import type { Clock } from "../../../../shared/clock/clock";

import { CLOCK_TOKEN } from "../../../../shared/clock/clock.tokens";
import { MembersService } from "../../../members";
import { TasksService } from "../../../tasks";
import { AiUnavailableError, InvalidAgentOutputError } from "../../ai.errors";
import { AgentRuntime } from "../../runtime/agent.runtime";
import { DAILY_PLAN_LIMITS, DAILY_PLAN_MODEL } from "./config";
import { DAILY_PLAN_AGENT_NAME, DAILY_PLAN_OUTPUT_NAME } from "./constants";
import { createGetTaskTool } from "./get-task.tool";
import { createListTasksTool } from "./list-tasks.tool";
import { DailyPlanPrompt } from "./prompt";
import { createDailyPlanOutputSchema, expectedOrderLength } from "./schema";

const toPlanTask = ({ id, title, status, priority, parent }: Task): AiDailyPlanTask => ({
  id,
  title,
  status,
  priority,
  parent,
});

// The daily plan of one member: reads the member's open tasks through two tools and orders them. The member and the
// tasks are read before any model call, so an unknown member (404) and a member with nothing open cost nothing. The
// considered set is read once and bound to the tools and to the output check; the response is built from the saved
// tasks, never from model text. Nothing is stored (AC-BE-18).
@injectable()
export class DailyPlanService {
  constructor(
    @inject(AgentRuntime) private readonly runtime: AgentRuntime,
    @inject(DailyPlanPrompt) private readonly prompt: DailyPlanPrompt,
    @inject(TasksService) private readonly tasks: TasksService,
    @inject(MembersService) private readonly members: MembersService,
    @inject(CLOCK_TOKEN) private readonly clock: Clock,
  ) {}

  async plan({ memberId }: AiDailyPlanInput): Promise<AiDailyPlanResult> {
    await this.members.get(memberId);

    const { tasks: considered, openCount } = await this.tasks.listOpenAssigned(
      memberId,
      AI_DAILY_PLAN_MAX_CONSIDERED_TASKS,
    );
    if (openCount === 0) return this.emptyPlan();

    // One moment for the whole run, so both tools give the same signals for a task (AC-BE-10).
    const now = this.clock.now();
    const blockedCount = considered.filter(({ status }) => status === taskStatusSchema.enum.blocked).length;
    const orderLength = expectedOrderLength(considered);

    const result = await this.runtime.run({
      agent: DAILY_PLAN_AGENT_NAME,
      model: DAILY_PLAN_MODEL,
      ...this.prompt.build({
        consideredCount: considered.length,
        workableCount: considered.length - blockedCount,
        blockedCount,
        orderLength,
      }),
      output: { name: DAILY_PLAN_OUTPUT_NAME, schema: createDailyPlanOutputSchema(considered) },
      tools: [createListTasksTool(considered, now), createGetTaskTool(considered, now)],
      limits: DAILY_PLAN_LIMITS,
    });
    // No partial plan: a run that ended on a limit gets no answer. The step limit means the model never produced a
    // valid plan (502); the time limit is the provider being too slow (503) (AC-BE-16).
    if (result.status === "step-limit") throw new InvalidAgentOutputError();
    if (result.status !== "completed") throw new AiUnavailableError(new Error(`run ended: ${result.status}`));

    const byId = new Map(considered.map((task) => [task.id, task]));
    const taskOf = (taskId: string) => toPlanTask(byId.get(taskId) as Task);

    return {
      plan: {
        status: aiDailyPlanStatusSchema.enum.planned,
        order: result.output.order.map(({ taskId, reason }) => ({ task: taskOf(taskId), reason })),
        blocked: result.output.blocked.map(({ taskId, note }) => ({ task: taskOf(taskId), note })),
        openCount,
        consideredCount: considered.length,
      },
      trace: result.trace,
    };
  }

  private emptyPlan(): AiDailyPlanResult {
    return {
      plan: { status: aiDailyPlanStatusSchema.enum["nothing-to-plan"], order: [], blocked: [], openCount: 0, consideredCount: 0 },
      trace: { status: "completed", steps: [] },
    };
  }
}
