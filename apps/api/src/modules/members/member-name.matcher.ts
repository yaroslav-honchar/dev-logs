import type { Member } from "@packages/contract";

import { injectable } from "inversify";

import type { NameLengthRange } from "./members.types";

import { foldText } from "../../db/db.text-fold";
import { MEMBER_SIMILAR_MAX_DISTANCE, MEMBER_SIMILAR_MAX_SUGGESTIONS } from "./members.constants";

// Decides whether a new member name duplicates or resembles existing ones. Pure logic: the database narrows the
// candidates (exact lookup, name length), this class does the final comparison.
@injectable()
export class MemberNameMatcher {
  // Two names are the same name when their normalised forms are equal: no outer spaces, letter case ignored for any
  // Unicode letter, the three apostrophes one character (`foldText`, the same fold the database applies in a search).
  normalize(name: string): string {
    return foldText(name.trim());
  }

  // Length in letters (Unicode code points), the unit of the edit distance.
  lengthOf(normalizedName: string): number {
    return Array.from(normalizedName).length;
  }

  // Names within the similar distance differ in length by at most that distance, so only these lengths can match.
  similarLengthRange(normalizedName: string): NameLengthRange {
    const length = this.lengthOf(normalizedName);
    return { min: Math.max(0, length - MEMBER_SIMILAR_MAX_DISTANCE), max: length + MEMBER_SIMILAR_MAX_DISTANCE };
  }

  // Edit distance (insert, delete, replace one letter) counted in Unicode letters, not UTF-16 units.
  distance(first: string, second: string): number {
    const a = Array.from(first);
    const b = Array.from(second);
    let previous = Array.from({ length: b.length + 1 }, (_, index) => index);

    for (let row = 1; row <= a.length; row += 1) {
      const current = [row];

      for (let column = 1; column <= b.length; column += 1) {
        const replaceCost = a[row - 1] === b[column - 1] ? 0 : 1;

        current[column] = Math.min(
          (previous[column] ?? 0) + 1,
          (current[column - 1] ?? 0) + 1,
          (previous[column - 1] ?? 0) + replaceCost,
        );
      }

      previous = current;
    }

    return previous[b.length] ?? 0;
  }

  // The candidates close to the name, nearest first; equal distance keeps the candidates' order, so pass them in
  // alphabet order. At most MEMBER_SIMILAR_MAX_SUGGESTIONS.
  findSimilar(normalizedName: string, candidates: Member[]): Member[] {
    return candidates
      .map((member) => ({ member, distance: this.distance(normalizedName, this.normalize(member.name)) }))
      .filter(({ distance }) => distance <= MEMBER_SIMILAR_MAX_DISTANCE)
      .sort((first, second) => first.distance - second.distance)
      .slice(0, MEMBER_SIMILAR_MAX_SUGGESTIONS)
      .map(({ member }) => member);
  }
}
