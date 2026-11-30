// What an avatar shows for a name and a seed: the first letter of each of the first two words (one letter for a
// one-word name), and one of `colorCount` colours that stays the same for the same seed (an id), so a person keeps
// their colour everywhere.
export class AvatarLook {
  static initials(name: string): string {
    const words = name.trim().split(/\s+/u).filter((word) => word !== "");
    const initials = words.slice(0, 2).map((word) => [...word][0]).join("").toUpperCase();

    return initials === "" ? "?" : initials;
  }

  static colorIndex(seed: string, colorCount: number): number {
    let hash = 0;

    for (const character of seed) hash = (hash * 31 + (character.codePointAt(0) ?? 0)) >>> 0;
    return hash % colorCount;
  }
}
