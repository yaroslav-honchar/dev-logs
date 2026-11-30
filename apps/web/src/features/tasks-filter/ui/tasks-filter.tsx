"use client";

import type { TaskListOptions } from "../../../entities/task";

import { TasksFilterRules } from "../model";
import { TasksSearch } from "./tasks-search";
import { TasksViewOptions } from "./tasks-view-options";

type TasksFilterProps = {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
  canFilterByStatus?: boolean;
};

// The trailing controls of the page head: the search field and the "View options" pull-down.
export const TasksFilter = ({ options, onOptionsChange, canFilterByStatus = true }: TasksFilterProps) => {
  return (
    <>
      <TasksSearch
        key={options.search ?? ""}
        search={options.search}
        onSearch={(search) => onOptionsChange(TasksFilterRules.change(options, { search }))}
      />
      <TasksViewOptions options={options} onOptionsChange={onOptionsChange} canFilterByStatus={canFilterByStatus} />
    </>
  );
};
