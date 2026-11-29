import type { Member } from "@packages/contract";

import { describe, expect, it } from "vitest";

import { MemberNameMatcher } from "./member-name.matcher";

const matcher = new MemberNameMatcher();

function member(name: string): Member {
  return { id: `id-${name}`, name, createdAt: "2026-01-01T10:00:00.000Z" };
}

describe("MemberNameMatcher", () => {
  describe("normalize", () => {
    it("trims and ignores letter case, in Latin and Cyrillic", () => {
      expect(matcher.normalize("  Anna ")).toBe("anna");
      expect(matcher.normalize("ОЛЕНА")).toBe("олена");
      expect(matcher.normalize("ҐАНОК")).toBe("ґанок");
    });

    it("makes the three apostrophes one character, so such names are equal", () => {
      const forms = ["Мар'яна", "Мар’яна", "Марʼяна"].map((name) => matcher.normalize(name));

      expect(new Set(forms)).toEqual(new Set(["мар'яна"]));
      expect(matcher.lengthOf(forms[1] as string)).toBe(7);
    });
  });

  describe("lengthOf and similarLengthRange", () => {
    it("counts letters, not UTF-16 units", () => {
      expect(matcher.lengthOf("anna")).toBe(4);
      expect(matcher.lengthOf("олена")).toBe(5);
      expect(matcher.lengthOf("😀a")).toBe(2);
    });

    it("allows the similar distance either way and never goes below 0", () => {
      expect(matcher.similarLengthRange("anna")).toEqual({ min: 2, max: 6 });
      expect(matcher.similarLengthRange("al")).toEqual({ min: 0, max: 4 });
    });
  });

  describe("distance", () => {
    it("is 0 for equal strings and the length for an empty one", () => {
      expect(matcher.distance("anna", "anna")).toBe(0);
      expect(matcher.distance("", "")).toBe(0);
      expect(matcher.distance("", "anna")).toBe(4);
      expect(matcher.distance("anna", "")).toBe(4);
    });

    it("counts one insert, delete or replace as 1", () => {
      expect(matcher.distance("anna", "ana")).toBe(1);
      expect(matcher.distance("ana", "anna")).toBe(1);
      expect(matcher.distance("anna", "anda")).toBe(1);
    });

    it("adds up several edits", () => {
      expect(matcher.distance("anna", "andrew")).toBe(4);
      expect(matcher.distance("kitten", "sitting")).toBe(3);
    });

    it("is symmetric", () => {
      expect(matcher.distance("boris", "bo")).toBe(matcher.distance("bo", "boris"));
    });

    it("counts Unicode letters, not code units", () => {
      expect(matcher.distance("олена", "олёна")).toBe(1);
      expect(matcher.distance("ґанна", "ганна")).toBe(1);
      expect(matcher.distance("😀a", "😀b")).toBe(1);
    });
  });

  describe("findSimilar", () => {
    it("returns the members within the distance and none of the distant ones", () => {
      const result = matcher.findSimilar("anna", [member("Ana"), member("Andrew"), member("Annaaa")]);

      expect(result.map((found) => found.name)).toEqual(["Ana", "Annaaa"]);
    });

    it("compares ignoring letter case, also for Ukrainian", () => {
      expect(matcher.findSimilar("олёна", [member("ОЛЕНА")]).map((found) => found.name)).toEqual(["ОЛЕНА"]);
    });

    it("puts the nearest first and keeps the given order among equals", () => {
      const result = matcher.findSimilar("mara", [member("Maraaa"), member("Mar"), member("Mara1"), member("Mare")]);

      expect(result.map((found) => found.name)).toEqual(["Mar", "Mara1", "Mare", "Maraaa"]);
    });

    it("returns at most 5, keeping the nearest", () => {
      const candidates = [
        member("Mara11"),
        member("Mara1"),
        member("Mare"),
        member("Mari"),
        member("Marc"),
        member("Mark"),
        member("Mar"),
      ];

      const result = matcher.findSimilar("mara", candidates);

      expect(result).toHaveLength(5);
      expect(result.map((found) => found.name)).toEqual(["Mara1", "Mare", "Mari", "Marc", "Mark"]);
    });

    it("suggests a name at distance 2 and not one at distance 3, of the same length or two letters longer", () => {
      const result = matcher.findSimilar("anna", [member("Anxy"), member("Axyz"), member("Xnnaxy"), member("Annaxx")]);

      expect(result.map((found) => found.name)).toEqual(["Anxy", "Annaxx"]);
    });

    it("sees names that differ only in the apostrophe as the same distance 0", () => {
      expect(matcher.findSimilar("мар'яна", [member("Мар’яна")]).map((found) => found.name)).toEqual(["Мар’яна"]);
    });

    it("returns nothing when there are no candidates", () => {
      expect(matcher.findSimilar("anna", [])).toEqual([]);
    });
  });
});
