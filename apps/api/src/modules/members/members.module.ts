import { ContainerModule } from "inversify";

import { MemberNameMatcher } from "./member-name.matcher";
import { MembersRepository } from "./members.repository";
import { MembersRouter } from "./members.router";
import { MembersService } from "./members.service";

export const membersModule = new ContainerModule(({ bind }) => {
  bind(MemberNameMatcher).toSelf().inSingletonScope();
  bind(MembersRepository).toSelf().inSingletonScope();
  bind(MembersService).toSelf().inSingletonScope();
  bind(MembersRouter).toSelf().inSingletonScope();
});
