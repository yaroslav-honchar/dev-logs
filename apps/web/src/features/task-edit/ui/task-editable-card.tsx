"use client";

import type { Task } from "@packages/contract";

import { type TaskChange, TaskCard } from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { useEditTaskCard } from "../api/task-edit-card.mutation";
import { TaskCardEdit } from "../model";
import { TaskCardMenu } from "./task-card-menu";

type TaskEditableCardProps = {
  task: Task;
  // The heading of the column the card is in: focus goes there when a change takes the card off the board.
  headingId: string;
};

// A board card whose status, priority and assignee change in place. While a change is saved the card keeps the saved
// values and says so; a failed change leaves the old values, says what went wrong on the card and offers a retry.
// The rules are `TaskCardEdit`.
export const TaskEditableCard = ({ task, headingId }: TaskEditableCardProps) => {
  const mutation = useEditTaskCard(headingId);

  const notice = TaskCardEdit.notice(mutation, task);

  const change = (taskChange: TaskChange) => {
    const attempt = TaskCardEdit.attempt(task, taskChange, mutation.isPending);

    if (attempt !== undefined) mutation.mutate(attempt);
  };

  const retry = () => {
    const attempt = TaskCardEdit.retry(mutation);

    if (attempt !== undefined) mutation.mutate(attempt);
  };

  return (
    <TaskCard
      task={task}
      isPending={mutation.isPending}
      menu={<TaskCardMenu task={task} onChange={change} />}
      notice={(
        <>
          <p role="status" className="text-muted-foreground type-callout relative empty:hidden">
            {mutation.isPending && "Saving…"}
          </p>
          {notice !== undefined && (
            <div role="alert" className="text-destructive type-callout relative flex flex-col gap-1.5">
              <p>{notice.message}</p>
              <div className="flex gap-1">
                {notice.canRetry && <Button type="button" size="xs" variant="outline" onClick={retry}>Try again</Button>}
                <Button type="button" size="xs" variant="ghost" onClick={() => mutation.reset()}>Dismiss</Button>
              </div>
            </div>
          )}
        </>
      )}
    />
  );
};
