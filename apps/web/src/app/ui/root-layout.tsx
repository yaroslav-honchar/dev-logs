import { type ReactNode, Suspense } from "react";

import "../styles/globals.css";
import { CurrentMemberBoundary } from "./current-member-boundary";
import { CurrentMemberFallback } from "./current-member-fallback";
import { QueryProvider } from "./query-provider";

type RootLayoutProps = {
  children: ReactNode;
};

// The member lookup waits for the API, so it sits under Suspense: the first bytes (and a loading state) go out at once.
export const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    <html lang="en">
      <body className="bg-background text-foreground min-h-screen antialiased">
        <QueryProvider>
          <Suspense fallback={<CurrentMemberFallback />}>
            <CurrentMemberBoundary>{children}</CurrentMemberBoundary>
          </Suspense>
        </QueryProvider>
      </body>
    </html>
  );
};
