import { DB_SORT_ALPHABET } from "./db.constants";

// Turns a name into a key whose binary order is the order of the alphabet. Letters become code points from 1 up in
// alphabet order; any other character gets the marker, which sorts after them, followed by itself, so those compare by
// code point. Letter case is ignored.
export class AlphabetSortKey {
  private static readonly OTHER_MARKER = String.fromCodePoint(0x10ffff);
  private readonly keyByCharacter: Map<string, string>;

  constructor(alphabet: string = DB_SORT_ALPHABET) {
    this.keyByCharacter = new Map([...alphabet].map((character, rank) => [character, String.fromCodePoint(rank + 1)]));
  }

  keyOf(name: string): string {
    let key = "";

    for (const character of name.toLowerCase()) {
      key += this.keyByCharacter.get(character) ?? AlphabetSortKey.OTHER_MARKER + character;
    }

    return key;
  }
}
