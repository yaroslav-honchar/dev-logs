export type TaskCardFocusTarget = "menu-button" | "heading" | "none";

// Where focus goes after a change from a card's menu has been saved and the board re-rendered. The card may have moved
// to another column (its menu button is found again), or left the board (its old column's heading takes the focus).
export class TaskCardFocus {
  static MENU_ATTRIBUTE = "data-task-card-menu";

  // Focus is moved only when it was lost; a user who went elsewhere meanwhile is left alone.
  static decide(isFocusLost: boolean, hasMenuButton: boolean, hasHeading: boolean): TaskCardFocusTarget {
    if (!isFocusLost) return "none";
    if (hasMenuButton) return "menu-button";
    return hasHeading ? "heading" : "none";
  }

  static restore(taskId: string, headingId: string): void {
    const menuButton = document.querySelector<HTMLElement>(`[${TaskCardFocus.MENU_ATTRIBUTE}="${CSS.escape(taskId)}"]`);
    const heading = document.getElementById(headingId);
    const isFocusLost = document.activeElement === null || document.activeElement === document.body;

    const target = TaskCardFocus.decide(isFocusLost, menuButton !== null, heading !== null);

    if (target === "menu-button") menuButton?.focus();
    if (target === "heading") heading?.focus();
  }
}
