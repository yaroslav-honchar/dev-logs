import { TaskNotFound } from "../../../entities/task";

export function TaskNotFoundPage() {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <TaskNotFound />
    </main>
  );
}
