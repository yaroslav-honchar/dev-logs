import type { SidebarItemId } from "../model";

// The tint of each item's icon (a mark, not text).
export const APP_SIDEBAR_ITEM_ACCENTS = {
  "all-tasks": "text-mac-blue-ink",
  "my-tasks": "text-mac-orange-ink",
  "unassigned": "text-mac-gray-ink",
  "daily-plan": "text-mac-green-ink",
  "members": "text-mac-purple-ink",
} as const satisfies Record<SidebarItemId, string>;
