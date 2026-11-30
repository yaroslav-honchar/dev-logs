import type { MouseEvent } from "react";

import { type TaskLevelHint, useTaskLevelHintStore, useTaskModalOpenerStore } from "../model";
import { TaskModalAddress } from "./task-modal-address";
import { TaskModalHistory } from "./task-modal-history";

// Moves between modal addresses with the History API, which Next keeps in step with `useSearchParams`: opening or
// closing a task asks the server for nothing, so one page of the list still costs one API request. The browser's own
// handling stays for a modified click (a new tab).
export class TaskModalNavigation {
  static open(href: string): void {
    const isModalOpen = TaskModalNavigation.isOpen();

    window.history.pushState(TaskModalHistory.stateAfterPush(window.history.state, isModalOpen), "", href);
  }

  private static isOpen(): boolean {
    return TaskModalAddress.read(new URLSearchParams(window.location.search)).kind !== "closed";
  }

  // The click of a link to a task: the modal opens in place; the link is the opener when no modal is open yet.
  // `hint` is what the link knows about the task's level, kept for the modal (never put in the address).
  static handleClick(event: MouseEvent<HTMLElement>, href: string, hint?: TaskLevelHint): void {
    const isModified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

    if (event.defaultPrevented || event.button !== 0 || isModified) return;
    event.preventDefault();
    if (hint !== undefined) useTaskLevelHintStore.getState().remember(hint);
    if (!TaskModalNavigation.isOpen()) useTaskModalOpenerStore.getState().remember(event.currentTarget);
    TaskModalNavigation.open(href);
  }

  // Going back is asynchronous: until the browser reports it (`popstate`) the history state is still the old one, and a
  // second close (a double Escape) would go back again and leave the page.
  private static isGoingBack = false;

  // Escape and the close button close the modal entirely, whatever tasks were opened in it.
  static close(href: string): void {
    if (TaskModalNavigation.isGoingBack) return;
    const depth = TaskModalHistory.depthOf(window.history.state);

    if (depth === 0) {
      window.history.replaceState(null, "", href);
      return;
    }

    TaskModalNavigation.isGoingBack = true;
    window.addEventListener("popstate", () => (TaskModalNavigation.isGoingBack = false), { once: true });
    window.history.go(-depth);
  }

  // Shows another task in place of the open one (a deleted subtask gives way to its parent).
  static replace(href: string): void {
    window.history.replaceState(TaskModalHistory.stateAfterReplace(window.history.state), "", href);
  }
}
