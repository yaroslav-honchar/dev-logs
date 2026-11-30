"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { type ReactNode, useState } from "react";

import { QUERY_STALE_TIME_MS } from "../config/query.constants";

type QueryProviderProps = {
  children: ReactNode;
};

// One client per browser session: useState keeps it across re-renders; the retry button of the UI is the retry policy.
export const QueryProvider = ({ children }: QueryProviderProps) => {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: QUERY_STALE_TIME_MS } },
  }));

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
