import { describe, expect, it } from "vitest";

import { AvatarLook } from "./avatar-look";

describe("AvatarLook", () => {
  it.each([
    ["Anna", "A"],
    ["Anna Kovalenko", "AK"],
    ["  ivo   van  ivanov ", "IV"],
    ["Ілля Сидоренко", "ІС"],
    ["Марія   Петренко-Коваль", "МП"],
    ["Мар'яна", "М"],
    ["Мар'яна Іваненко", "МІ"],
    ["Анна-Марія", "А"],
    ["anna maria", "AM"],
    ["🚀 Rocket", "🚀R"],
    ["", "?"],
    ["   ", "?"],
  ])("takes the initials of %j as %j", (name, initials) => {
    expect(AvatarLook.initials(name)).toBe(initials);
  });

  it("gives the same seed the same colour, always inside the palette", () => {
    const seed = "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5b";

    expect(AvatarLook.colorIndex(seed, 5)).toBe(AvatarLook.colorIndex(seed, 5));

    for (const id of [seed, "a", "", "0190a3c4-7b6e-7a41-8f2b-9c1d2e3f4a5c"]) {
      const index = AvatarLook.colorIndex(id, 5);

      expect(index).toBeGreaterThanOrEqual(0);
      expect(index).toBeLessThan(5);
    }
  });

  it("spreads different seeds over the palette", () => {
    const indexes = Array.from({ length: 40 }, (_, number) => AvatarLook.colorIndex(`member-${number}`, 5));

    expect(new Set(indexes).size).toBeGreaterThan(2);
  });
});
