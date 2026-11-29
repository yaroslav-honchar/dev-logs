import { describe, expect, it } from "vitest";

import { ContractErrorMapper } from "./contract-error.mapper";
import { DomainError } from "./domain.error";
import { NotFoundError } from "./not-found.error";

class TakenError extends DomainError<{ id: string }> {
  readonly code = "TAKEN";

  constructor() {
    super("Already taken", { id: "a" });
  }
}

const constructors = {
  NOT_FOUND: ({ message }: { message: string }) => new Error(`typed NOT_FOUND: ${message}`),
  TAKEN: ({ message, data }: { message: string; data?: unknown }) =>
    new Error(`typed TAKEN: ${message} ${JSON.stringify(data)}`),
};

describe("ContractErrorMapper", () => {
  const mapper = new ContractErrorMapper();

  it("maps a domain error to the route's constructor with the same code, message and data", () => {
    expect(mapper.map(new NotFoundError("Task"), constructors)).toEqual(new Error("typed NOT_FOUND: Task not found"));
    expect(mapper.map(new TakenError(), constructors)).toEqual(new Error('typed TAKEN: Already taken {"id":"a"}'));
  });

  it("passes a domain error through when the route does not declare its code", () => {
    const error = new TakenError();

    expect(mapper.map(error, { NOT_FOUND: constructors.NOT_FOUND })).toBe(error);
  });

  it("passes any other error through", () => {
    const error = new TypeError("boom");

    expect(mapper.map(error, constructors)).toBe(error);
    expect(mapper.map("text", constructors)).toBe("text");
  });

  it("does not take a property inherited from Object as a constructor", () => {
    class ToStringError extends DomainError {
      readonly code = "toString";
    }
    const error = new ToStringError("odd");

    expect(mapper.map(error, {})).toBe(error);
  });

  describe("run", () => {
    it("returns the result of the work", async () => {
      expect(await mapper.run(constructors, () => Promise.resolve(42))).toBe(42);
    });

    it("throws the mapped error when the work fails with a domain error", async () => {
      const failure = await mapper.run(constructors, () => Promise.reject(new NotFoundError("Member"))).catch(
        (error: unknown) => error,
      );

      expect(failure).toEqual(new Error("typed NOT_FOUND: Member not found"));
    });

    it("throws any other failure unchanged", async () => {
      const error = new RangeError("x");

      await expect(mapper.run(constructors, () => Promise.reject(error))).rejects.toBe(error);
    });
  });
});
