// What a member lookup sends for the text typed so far: nothing when it is blank.
export class MemberSearchDraft {
  static toSearch(draft: string): string | undefined {
    return draft.trim() || undefined;
  }
}
