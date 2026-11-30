type RawSearchParams = Record<string, string | string[] | undefined>;

// Next hands over the first value of a repeated parameter as an array; the first one counts, as in the browser.
export class TasksPageSearchParams {
  static toUrlSearchParams(raw: RawSearchParams): URLSearchParams {
    const params = new URLSearchParams();

    for (const [name, value] of Object.entries(raw)) {
      const first = Array.isArray(value) ? value[0] : value;

      if (first !== undefined) params.set(name, first);
    }

    return params;
  }
}
