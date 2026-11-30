import { describe, expect, it } from "vitest";

import { createBffFailure } from "../../../shared/bff";
import { MemberCreateOutcomes } from "./member-create-outcome";

const ANNA = { id: "0190f0a0-0000-7000-8000-000000000001", name: "Anna", createdAt: "2026-11-30T10:00:00.000Z" };

describe("MemberCreateOutcomes.from", () => {
  it.each([
    { kind: "created", member: ANNA },
    { kind: "taken", existing: ANNA },
    { kind: "similar", suggestions: [ANNA] },
  ] as const)("shows the reply of kind $kind as it is", (reply) => {
    expect(MemberCreateOutcomes.from({ ok: true, data: reply })).toEqual(reply);
  });

  it("shows the message of a failure", () => {
    const error = createBffFailure("TOO_MANY_REQUESTS");

    expect(MemberCreateOutcomes.from({ ok: false, error })).toEqual({ kind: "failed", message: error.message });
  });
});
