import { BffRequestError } from "./bff.errors";
import { createBffFailure } from "./bff.failures";
import { isBffFailure } from "./bff.guards";

// Reads from the web server's own routes; the answer is parsed by the caller's schema, not trusted as typed.
export const fetchBff = async <Data>(
  path: string,
  parse: (data: unknown) => Data,
  signal?: AbortSignal,
): Promise<Data> => {
  const response = await fetchOrUnavailable(path, signal);
  const body = await readJson(response);

  if (response.ok) return parse(body);
  throw new BffRequestError(isBffFailure(body) ? body : createBffFailure("INTERNAL"));
};

const fetchOrUnavailable = async (path: string, signal?: AbortSignal): Promise<Response> => {
  try {
    return await fetch(path, { signal });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new BffRequestError(createBffFailure("UNAVAILABLE"));
  }
};

const readJson = async (response: Response): Promise<unknown> => {
  try {
    return await response.json();
  } catch {
    // An answer that is not JSON (a proxy page, a crash) is an internal failure, not data.
    return undefined;
  }
};
