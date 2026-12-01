import { type ReactNode, Suspense } from "react";

import "../styles/globals.css";
import { TooltipProvider } from "../../shared/ui/tooltip";
import { CurrentMemberBoundary } from "./current-member-boundary";
import { CurrentMemberFallback } from "./current-member-fallback";
import { QueryProvider } from "./query-provider";
import { TaskImproveProvider } from "./task-improve-provider";

type RootLayoutProps = {
  children: ReactNode;
};

// The member lookup waits for the API, so it sits under Suspense: the first bytes (and a loading state) go out at once.
export const RootLayout = ({ children }: RootLayoutProps) => {
  return (
    <html lang="en">
      <body className="bg-background text-foreground min-h-screen antialiased">
        <QueryProvider>
          <TooltipProvider>
            <TaskImproveProvider>
              <Suspense fallback={<CurrentMemberFallback />}>
                <CurrentMemberBoundary>{children}</CurrentMemberBoundary>
              </Suspense>
            </TaskImproveProvider>
          </TooltipProvider>
        </QueryProvider>
      </body>
    </html>
  );
};
