"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { QUERY_STALE_TIME_MS } from "../config/query.constants";

// One client per browser session: useState keeps it across re-renders; the retry button of the UI is the retry policy.
export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: QUERY_STALE_TIME_MS } },
  }));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
