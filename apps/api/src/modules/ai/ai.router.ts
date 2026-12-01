import { contract } from "@packages/contract";
import { implement } from "@packages/contract/server";
import { inject, injectable } from "inversify";

import type { ApiContext } from "../../shared/errors/errors.types";

import { ContractErrorMapper } from "../../shared/errors/contract-error.mapper";
import { DailyPlanService } from "./agents/daily-plan/service";
import { TaskDecompositionService } from "./agents/task-decomposition/service";
import { TaskImprovementService } from "./agents/task-improvement/service";

const aiImplementer = implement(contract.ai).$context<ApiContext>();

@injectable()
export class AiRouter {
  readonly router = aiImplementer.router({
    improveTask: aiImplementer.improveTask.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.taskImprovementService.improve(input))),
    decomposeTask: aiImplementer.decomposeTask.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.taskDecompositionService.decompose(input))),
    planDay: aiImplementer.planDay.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.dailyPlanService.plan(input))),
  });

  constructor(
    @inject(TaskImprovementService) private readonly taskImprovementService: TaskImprovementService,
    @inject(TaskDecompositionService) private readonly taskDecompositionService: TaskDecompositionService,
    @inject(DailyPlanService) private readonly dailyPlanService: DailyPlanService,
    @inject(ContractErrorMapper) private readonly errorMapper: ContractErrorMapper,
  ) {}
}
