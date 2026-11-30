import { taskIdSchema } from "@packages/contract";

export const TASK_MODAL_PARAM = "task";

export type TaskModalState =
  | { readonly kind: "closed" }
  | { readonly kind: "open"; readonly id: string }
  // The address names a task, but not by a valid id: the modal says "not found".
  | { readonly kind: "invalid" };

// The open task lives in the address of the view it covers (`?task=<id>` next to the view's own options), so a reload
// and a shared link open the same modal; no parameter means no modal.
export class TaskModalAddress {
  static read(params: URLSearchParams): TaskModalState {
    const value = params.get(TASK_MODAL_PARAM);

    if (value === null) return { kind: "closed" };
    const id = taskIdSchema.safeParse(value);

    return id.success ? { kind: "open", id: id.data } : { kind: "invalid" };
  }

  // The address of the same view with the task `id` open, or with the modal closed for `null`.
  static href(pathname: string, params: URLSearchParams, id: string | null): string {
    const next = new URLSearchParams(params);

    if (id === null) next.delete(TASK_MODAL_PARAM);
    else next.set(TASK_MODAL_PARAM, id);
    const query = next.toString();

    return query === "" ? pathname : `${pathname}?${query}`;
  }
}
