import { describe, expect, it } from "vitest";

import { AlphabetSortKey } from "./db.sort-key";

const sortKey = new AlphabetSortKey();

// Compares the way SQLite does: the UTF-8 bytes of the keys.
function sortNames(names: string[]): string[] {
  const bytes = (name: string) => Buffer.from(sortKey.keyOf(name));
  return [...names].sort((a, b) => Buffer.compare(bytes(a), bytes(b)));
}

describe("AlphabetSortKey", () => {
  it("puts і before о, so іван comes before олена", () => {
    expect(sortNames(["олена", "іван"])).toEqual(["іван", "олена"]);
  });

  it("puts ґ after г", () => {
    expect(sortNames(["ґанок", "гора", "дім"])).toEqual(["гора", "ґанок", "дім"]);
  });

  it("puts є after е and ї after і", () => {
    expect(sortNames(["Є", "ж", "е"])).toEqual(["е", "Є", "ж"]);
    expect(sortNames(["ї", "й", "і"])).toEqual(["і", "ї", "й"]);
  });

  it("ignores letter case", () => {
    expect(sortKey.keyOf("АННА")).toBe(sortKey.keyOf("анна"));
    expect(sortKey.keyOf("Anna")).toBe(sortKey.keyOf("aNNA"));
  });

  it("puts Ukrainian letters before Latin, and digits before both", () => {
    expect(sortNames(["anna", "я", "7up", "а"])).toEqual(["7up", "а", "я", "anna"]);
  });

  it("orders mixed Latin and Cyrillic names by the alphabet", () => {
    expect(sortNames(["Олена", "Boris", "Анна", "Zed", "Іван", "Anna"])).toEqual([
      "Анна",
      "Іван",
      "Олена",
      "Anna",
      "Boris",
      "Zed",
    ]);
  });

  it("puts other characters after letters, by code point", () => {
    expect(sortNames(["~x", "zeta", "!x", "#x"])).toEqual(["zeta", "!x", "#x", "~x"]);
  });

  it("puts space, hyphen and apostrophe before digits and letters", () => {
    expect(sortNames(["Anna", "Anna-Maria", "Anna Maria", "Anna'", "Annab", "Anna1"])).toEqual([
      "Anna",
      "Anna Maria",
      "Anna-Maria",
      "Anna'",
      "Anna1",
      "Annab",
    ]);
    expect(sortNames(["Олена", "О'Брайен", "О-к", "О к"])).toEqual(["О к", "О-к", "О'Брайен", "Олена"]);
    expect(sortNames(["Дарʼя", "Дарʼ", "Дара", "Дар’я"])).toEqual(["Дар’я", "Дарʼ", "Дарʼя", "Дара"]);
  });

  it("puts a shorter name before a longer one that starts with it", () => {
    expect(sortNames(["anna", "ann", "ан"])).toEqual(["ан", "ann", "anna"]);
  });
});
