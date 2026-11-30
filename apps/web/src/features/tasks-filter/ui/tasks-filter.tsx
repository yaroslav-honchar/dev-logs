"use client";

import { useId } from "react";

import {
  type TaskListOptions,
  TASK_SORT_CHOICES,
  TASK_STATUS_LABELS,
  taskStatusSchema,
} from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { Label } from "../../../shared/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../shared/ui/select";
import { TASKS_FILTER_ALL_STATUSES } from "../config/tasks-filter.constants";
import { TasksFilterRules } from "../model";
import { TasksAssigneeFilter } from "./tasks-assignee-filter";
import { TasksSearch } from "./tasks-search";

interface TasksFilterProps {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
}

export function TasksFilter({ options, onOptionsChange }: TasksFilterProps) {
  const statusId = useId();
  const sortId = useId();

  return (
    <section aria-label="Filter and sort tasks" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={statusId}>Status</Label>
          <Select
            value={options.status ?? TASKS_FILTER_ALL_STATUSES}
            onValueChange={(value) => {
              const status = taskStatusSchema.safeParse(value).data;
              onOptionsChange(TasksFilterRules.change(options, { status }));
            }}
          >
            <SelectTrigger id={statusId} className="w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value={TASKS_FILTER_ALL_STATUSES}>All statuses</SelectItem>
              {taskStatusSchema.options.map((status) => (
                <SelectItem key={status} value={status}>{TASK_STATUS_LABELS[status]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <TasksAssigneeFilter
          assignee={options.assignee}
          onAssigneeChange={(assignee) => onOptionsChange(TasksFilterRules.change(options, { assignee }))}
        />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor={sortId}>Sort</Label>
          <Select
            value={TasksFilterRules.sortValue(options)}
            onValueChange={(value) => {
              const choice = TASK_SORT_CHOICES.find((candidate) => TasksFilterRules.sortValue(candidate) === value);
              if (choice !== undefined) onOptionsChange(TasksFilterRules.change(options, choice));
            }}
          >
            <SelectTrigger id={sortId} className="w-56"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TASK_SORT_CHOICES.map((choice) => (
                <SelectItem key={TasksFilterRules.sortValue(choice)} value={TasksFilterRules.sortValue(choice)}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {TasksFilterRules.hasFilters(options) && (
          <Button type="button" variant="ghost" onClick={() => onOptionsChange(TasksFilterRules.clear(options))}>
            Clear filters
          </Button>
        )}
      </div>
      <TasksSearch
        key={options.search ?? ""}
        search={options.search}
        onSearch={(search) => onOptionsChange(TasksFilterRules.change(options, { search }))}
      />
    </section>
  );
}
