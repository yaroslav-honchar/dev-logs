// Base of every business-rule failure. `code` equals the contract's error code, so `ContractErrorMapper` can turn the
// error into the route's typed error; `data` is that error's payload.
export abstract class DomainError<Data = undefined> extends Error {
  abstract readonly code: string;

  constructor(message: string, readonly data?: Data) {
    super(message);
    this.name = new.target.name;
  }
}
