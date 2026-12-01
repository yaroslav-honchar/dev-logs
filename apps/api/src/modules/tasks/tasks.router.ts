import { contract } from "@packages/contract";
import { implement } from "@packages/contract/server";
import { inject, injectable } from "inversify";

import type { ApiContext } from "../../shared/errors/errors.types";

import { ContractErrorMapper } from "../../shared/errors/contract-error.mapper";
import { TasksService } from "./tasks.service";

const tasksImplementer = implement(contract.tasks).$context<ApiContext>();

@injectable()
export class TasksRouter {
  readonly router = tasksImplementer.router({
    list: tasksImplementer.list.handler(({ input }) => this.tasksService.list(input)),
    get: tasksImplementer.get.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.tasksService.get(input.params.id))),
    create: tasksImplementer.create.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.tasksService.create(input))),
    createSubtasks: tasksImplementer.createSubtasks.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.tasksService.createSubtasks(input))),
    update: tasksImplementer.update.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.tasksService.update(input.params.id, input.body))),
    delete: tasksImplementer.delete.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.tasksService.delete(input.params.id))),
  });

  constructor(
    @inject(TasksService) private readonly tasksService: TasksService,
    @inject(ContractErrorMapper) private readonly errorMapper: ContractErrorMapper,
  ) {}
}
