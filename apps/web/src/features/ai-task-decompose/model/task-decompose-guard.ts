// One request at a time (decompose or accept), and no answer for a request that was cancelled. `begin` flips the flag
// in the same call (`isPending` of a mutation turns true only after a re-render, so a double click would send twice);
// `cancel` runs when the modal closes or shows another task, so a late answer finds its token out of date and is
// dropped.
export class TaskDecomposeGuard {
  private generation = 0;
  private isRunning = false;

  // The token of the request that may start, or undefined while another one runs.
  begin(): number | undefined {
    if (this.isRunning) return undefined;
    this.isRunning = true;
    return this.generation;
  }

  // True when the answer still belongs to a live request and may be shown.
  finish(token: number): boolean {
    if (token !== this.generation) return false;
    this.isRunning = false;
    return true;
  }

  cancel(): void {
    this.generation += 1;
    this.isRunning = false;
  }
}
