import type { Task } from "@packages/contract";

// What the web server tells the browser about a create request: a parsed task, the one refusal of this entity, or an
// answer of the API that could not be read (the task may exist).
export type TaskCreateReply =
  | { readonly kind: "created"; readonly task: Task }
  | { readonly kind: "too-deep" }
  | { readonly kind: "unreadable" };
