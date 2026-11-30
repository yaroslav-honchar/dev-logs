interface Focusable {
  readonly isConnected: boolean;
}

// Where focus goes when the modal closes: the row or card it was opened from while that is still on the page, else
// the page heading (an address opened it, or the row is gone after a delete).
export class TaskModalFocus {
  static target<T extends Focusable>(opener: T | null, heading: T | null): T | null {
    return opener !== null && opener.isConnected ? opener : heading;
  }
}
