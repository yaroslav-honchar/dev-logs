import { TaskCardSkeleton, TaskColumnHead, taskStatusSchema } from "../../../entities/task";
import { TASK_BOARD_COLUMN_CLASS, TASK_BOARD_SCROLLER_CLASS, TASK_BOARD_SKELETON_CARDS } from "../config/task-board.constants";

// The cards of one loading column.
export const TaskBoardCardsSkeleton = () => {
  return (
    <ul role="status" aria-label="Loading tasks" className="flex flex-col gap-2">
      {Array.from({ length: TASK_BOARD_SKELETON_CARDS }, (_, index) => <TaskCardSkeleton key={index} />)}
    </ul>
  );
};

// Three columns of the board's shape, so the page does not jump when the tasks arrive.
export const TaskBoardSkeleton = () => {
  return (
    <div className={TASK_BOARD_SCROLLER_CLASS}>
      {taskStatusSchema.options.map((status) => (
        <section key={status} className={TASK_BOARD_COLUMN_CLASS}>
          <TaskColumnHead status={status} headingId={`board-skeleton-${status}`} />
          <TaskBoardCardsSkeleton />
        </section>
      ))}
    </div>
  );
};
