import type { ReactNode } from "react";

import { cn } from "@/shared/lib/cn";

type EmptyStateProps = {
  icon: ReactNode;
  title: string;
  description?: string;
  // One action: a ghost or blue button or a link.
  children?: ReactNode;
  className?: string;
  // The level of the title: a screen that is the whole page has no other heading, so it is the `h1`.
  as?: "h1" | "h2";
};

// Empty, error and not-found screens share one layout: a quiet icon, a line, a sentence and one way forward.
const EmptyState = ({ icon, title, description, children, className, as: Heading = "h2" }: EmptyStateProps) => {
  return (
    <div data-slot="empty-state" className={cn("flex flex-col items-center gap-2 px-4 py-16 text-center", className)}>
      <span aria-hidden="true" className="text-muted-foreground mb-1 [&_svg]:size-8">{icon}</span>
      <Heading className="type-heading">{title}</Heading>
      {description !== undefined && <p className="text-muted-foreground type-body max-w-sm wrap-anywhere">{description}</p>}
      {children !== undefined && <div className="mt-2">{children}</div>}
    </div>
  );
};

export { EmptyState };
