import { describe, expect, it } from "vitest";

import { foldText } from "./db.text-fold";

describe("foldText", () => {
  it("lower-cases every Unicode letter", () => {
    expect(foldText("ANNA Олена ҐАНОК")).toBe("anna олена ґанок");
  });

  it("writes the three apostrophes as the ASCII one and leaves other characters alone", () => {
    expect(foldText("Мар'яна Мар’яна Марʼяна O`Neil")).toBe("мар'яна мар'яна мар'яна o`neil");
  });
});
