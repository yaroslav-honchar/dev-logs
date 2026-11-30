"use client";

import type { ComponentProps } from "react";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";

import { TaskModalAddress, TaskModalNavigation } from "../lib";

type TaskLinkProps = {
  id: string;
  isSubtask?: boolean;
} & Omit<ComponentProps<typeof Link>, "href" | "onClick">;

// A link to a task: it opens the task in the modal over the current view. The href is a real address of the view, so
// a modified click (a new tab) and a copied link still work. `isSubtask` is what the caller knows of the task's level
// (omit it when unknown): the modal then skips the subtasks of a subtask.
export const TaskLink = ({
  id,
  isSubtask,
  ...props
}: TaskLinkProps) => {
  const pathname = usePathname() ?? "/";
  const params = useSearchParams();
  const href = TaskModalAddress.href(pathname, new URLSearchParams(params?.toString()), id);
  const hint = isSubtask === undefined ? undefined : { id, isSubtask };

  return (
    <Link
      {...props}
      href={href}
      scroll={false}
      onClick={(event) => TaskModalNavigation.handleClick(event, href, hint)}
    />
  );
};
