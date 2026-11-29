import { ContainerModule } from "inversify";

import { ContractErrorMapper } from "./contract-error.mapper";

export const errorsModule = new ContainerModule(({ bind }) => {
  bind(ContractErrorMapper).toSelf().inSingletonScope();
});
