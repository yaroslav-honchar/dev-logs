// A column is 272 px wide with a 24 px gap; the board scrolls sideways when they do not fit. `relative` makes it the
// containing block of the screen-reader-only text (absolute), so that text does not widen the page.
export const TASK_BOARD_SCROLLER_CLASS = "relative flex flex-1 items-start gap-6 overflow-x-auto pb-4";

export const TASK_BOARD_COLUMN_CLASS = "flex w-68 shrink-0 flex-col gap-3";

export const TASK_BOARD_SKELETON_CARDS = 3;
