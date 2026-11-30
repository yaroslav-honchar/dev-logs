export const TASK_MODAL_DEPTH_KEY = "taskModalDepth";

// Every address the modal pushed remembers how many pushed entries lie between it and the closed view: closing the
// modal goes back that far, so the history holds no copy of the view and Back never reopens a closed modal. A chain
// that began at an address (a shared link) has no closed entry to go back to: its entries count 0 and closing
// replaces the address instead.
export class TaskModalHistory {
  static depthOf(state: unknown): number {
    if (typeof state !== "object" || state === null) return 0;
    const depth = (state as Record<string, unknown>)[TASK_MODAL_DEPTH_KEY];

    return typeof depth === "number" && Number.isInteger(depth) && depth > 0 ? depth : 0;
  }

  static stateAfterPush(current: unknown, isModalOpen: boolean): Record<string, number> {
    const depth = TaskModalHistory.depthOf(current);

    return { [TASK_MODAL_DEPTH_KEY]: isModalOpen && depth === 0 ? 0 : depth + 1 };
  }

  static stateAfterReplace(current: unknown): Record<string, number> {
    return { [TASK_MODAL_DEPTH_KEY]: TaskModalHistory.depthOf(current) };
  }
}
