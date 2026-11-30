import type { Task } from "@packages/contract";

import { create } from "zustand";

export interface TaskCreatedEntry {
  readonly task: Task;
  // Counts the creations of this page load: a screen tells a new creation from the one it already knew by it.
  readonly sequence: number;
}

interface TaskCreatedState {
  created: TaskCreatedEntry | undefined;
  announce: (task: Task) => void;
  reset: () => void;
}

// The task just saved, whichever button saved it (the sidebar's or the list's): the list tells the user when its
// options hide it. Holds the task as the API returned it, not server data to read again.
export const useTaskCreatedStore = create<TaskCreatedState>()((set) => ({
  created: undefined,
  announce: (task) => set((state) => ({ created: { task, sequence: (state.created?.sequence ?? 0) + 1 } })),
  reset: () => set({ created: undefined }),
}));
