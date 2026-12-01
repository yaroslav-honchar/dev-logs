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

  it("puts Ukrainian letters before Latin, and digits after both", () => {
    expect(sortNames(["7even", "anna", "я", "а"])).toEqual(["а", "я", "anna", "7even"]);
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

  it("puts other characters, digits among them, after letters, by code point", () => {
    expect(sortNames(["~x", "zeta", "!x", "#x", "9x", "1x"])).toEqual(["zeta", "!x", "#x", "1x", "9x", "~x"]);
  });

  it("puts space, hyphen and apostrophe before letters", () => {
    expect(sortNames(["Anna", "Anna-Maria", "Anna Maria", "Anna'", "Annab", "Anna1"])).toEqual([
      "Anna",
      "Anna Maria",
      "Anna-Maria",
      "Anna'",
      "Annab",
      "Anna1",
    ]);
    expect(sortNames(["Олена", "О'Брайен", "О-к", "О к"])).toEqual(["О к", "О-к", "О'Брайен", "Олена"]);
    expect(sortNames(["Дарʼя", "Дарʼ", "Дара", "Дар’я"])).toEqual(["Дар’я", "Дарʼ", "Дарʼя", "Дара"]);
  });

  it("puts a shorter name before a longer one that starts with it", () => {
    expect(sortNames(["anna", "ann", "ан"])).toEqual(["ан", "ann", "anna"]);
  });
});
