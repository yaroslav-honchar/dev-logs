// Lets one write run at a time. `isPending` of a mutation only turns true after a re-render, so a second press that
// comes before it (a double click, Enter twice) would send the write again; this flag flips in the same call.
export class SingleFlight {
  private isRunning = false;

  // True for the caller that may start the write; false while another one has not finished.
  start(): boolean {
    if (this.isRunning) return false;
    this.isRunning = true;
    return true;
  }

  finish(): void {
    this.isRunning = false;
  }
}
