import { contract } from "@packages/contract";
import { implement } from "@packages/contract/server";
import { inject, injectable } from "inversify";

import type { ApiContext } from "../../shared/errors/errors.types";

import { ContractErrorMapper } from "../../shared/errors/contract-error.mapper";
import { MembersService } from "./members.service";

const membersImplementer = implement(contract.members).$context<ApiContext>();

@injectable()
export class MembersRouter {
  readonly router = membersImplementer.router({
    list: membersImplementer.list.handler(({ input }) => this.membersService.list(input)),
    get: membersImplementer.get.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.membersService.get(input.params.id))),
    create: membersImplementer.create.handler(({ input, errors }) =>
      this.errorMapper.run(errors, () => this.membersService.create(input))),
  });

  constructor(
    @inject(MembersService) private readonly membersService: MembersService,
    @inject(ContractErrorMapper) private readonly errorMapper: ContractErrorMapper,
  ) {}
}
