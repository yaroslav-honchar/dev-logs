import { create } from "zustand";

interface TaskModalOpenerState {
  opener: HTMLElement | null;
  remember: (element: HTMLElement) => void;
  take: () => HTMLElement | null;
}

// The row or card a click opened the modal from; the modal takes it when it opens, to give focus back on close.
export const useTaskModalOpenerStore = create<TaskModalOpenerState>()((set, get) => ({
  opener: null,
  remember: (element) => set({ opener: element }),
  take: () => {
    const { opener } = get();
    set({ opener: null });
    return opener;
  },
}));
