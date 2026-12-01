import { injectable } from "inversify";

import { DomainError } from "./domain.error";

type ContractErrorConstructor = (options: { message: string; data?: unknown }) => unknown;

// Turns a `DomainError` into the typed error the route declares in the contract, matched by `code`. Any other error,
// and a domain error the route does not declare, passes through unchanged.
@injectable()
export class ContractErrorMapper {
  map(error: unknown, errors: object): unknown {
    // `hasOwn`, not a plain lookup: a code like "toString" must not find a method inherited from Object.
    if (!(error instanceof DomainError) || !Object.hasOwn(errors, error.code)) return error;

    const construct = (errors as Record<string, ContractErrorConstructor | undefined>)[error.code];

    return construct ? construct({ message: error.message, data: error.data }) : error;
  }

  // The one wrapper every router handler uses: runs the work and throws its failure mapped.
  async run<Result>(errors: object, work: () => Promise<Result>): Promise<Result> {
    try {
      return await work();
    } catch (error) {
      throw this.map(error, errors);
    }
  }
}
