export const TASK_EDIT_NOT_FOUND = "This task or the chosen assignee no longer exists. Nothing was saved.";

// Top right of the card, above the title link that covers it; shown on hover, focus, while open and on touch.
export const TASK_CARD_MENU_BUTTON_CLASS = [
  "pointer-coarse:opacity-100 absolute top-2 right-2 z-10 opacity-0",
  "group-hover:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100",
].join(" ");
