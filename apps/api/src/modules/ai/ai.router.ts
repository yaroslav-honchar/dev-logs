import { contract } from "@packages/contract";
import { implement } from "@packages/contract/server";
import { inject, injectable } from "inversify";

import type { ApiContext } from "../../shared/errors/errors.types";

import { ContractErrorMapper } from "../../shared/errors/contract-error.mapper";
import { TaskImprovementService } from "./agents/task-improvement/service";

const aiImplementer = implement(contract.ai).$context<ApiContext>();

@injectable()
export class AiRouter {
  readonly router = aiImplementer.router({
    improveTask: aiImplementer.improveTask.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.taskImprovementService.improve(input))),
  });

  constructor(
    @inject(TaskImprovementService) private readonly taskImprovementService: TaskImprovementService,
    @inject(ContractErrorMapper) private readonly errorMapper: ContractErrorMapper,
  ) {}
}
