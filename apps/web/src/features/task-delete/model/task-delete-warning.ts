// What the confirmation says about the subtasks that go with the task.
export class TaskDeleteWarning {
  static subtasks(count: number): string {
    if (count === 0) return "This cannot be undone.";
    const noun = count === 1 ? "1 subtask" : `${count} subtasks`;

    return `Its ${noun} will be deleted too. This cannot be undone.`;
  }
}
