// The filled part of the subtask progress bar, 0 to 100.
export class TaskModalProgress {
  static percent(done: number, total: number): number {
    if (total <= 0) return 0;
    return Math.min(100, Math.max(0, Math.round((done / total) * 100)));
  }
}
