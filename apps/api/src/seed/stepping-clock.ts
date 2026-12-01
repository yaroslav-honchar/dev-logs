import type { Clock } from "../shared/clock/clock";

// Every read moves time one step on, so rows written one after another get different `createdAt` values.
export class SteppingClock implements Clock {
  private reads = 0;

  constructor(
    private readonly start: Date,
    private readonly stepMs: number,
  ) {}

  now(): Date {
    const moment = new Date(this.start.getTime() + this.reads * this.stepMs);

    this.reads += 1;

    return moment;
  }
}
