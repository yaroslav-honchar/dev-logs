import { create } from "zustand";

// What the opener of the modal already knows about the task it opens: a row of a subtask knows the task is a subtask,
// a link to a parent knows it is not. A shared link or a reload knows nothing, and the store is empty then.
export interface TaskLevelHint {
  readonly id: string;
  readonly isSubtask: boolean;
}

interface TaskLevelHintState {
  hint: TaskLevelHint | null;
  remember: (hint: TaskLevelHint) => void;
}

export const useTaskLevelHintStore = create<TaskLevelHintState>()((set) => ({
  hint: null,
  remember: (hint) => set({ hint }),
}));
