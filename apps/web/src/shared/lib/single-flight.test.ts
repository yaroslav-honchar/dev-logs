import { describe, expect, it } from "vitest";

import { SingleFlight } from "./single-flight";

describe("SingleFlight", () => {
  it("lets the first press start and refuses the second until the write finishes", () => {
    const flight = new SingleFlight();

    expect(flight.start()).toBe(true);
    expect(flight.start()).toBe(false);
    expect(flight.start()).toBe(false);
  });

  it("lets a new write start after the previous one finished", () => {
    const flight = new SingleFlight();

    flight.start();
    flight.finish();
    expect(flight.start()).toBe(true);
  });
});
