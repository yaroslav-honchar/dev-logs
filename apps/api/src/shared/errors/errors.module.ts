import { ContainerModule } from "inversify";

import { ContractErrorMapper } from "./contract-error.mapper";
import { ErrorLogSerializer } from "./error-log.serializer";
import { ErrorResponseBuilder } from "./error-response.builder";
import { UnexpectedErrorReporter } from "./unexpected-error.reporter";

export const errorsModule = new ContainerModule(({ bind }) => {
  bind(ContractErrorMapper).toSelf().inSingletonScope();
  bind(ErrorResponseBuilder).toSelf().inSingletonScope();
  bind(ErrorLogSerializer).toSelf().inSingletonScope();
  bind(UnexpectedErrorReporter).toSelf().inSingletonScope();
});
