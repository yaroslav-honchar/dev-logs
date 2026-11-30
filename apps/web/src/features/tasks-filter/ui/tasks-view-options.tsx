"use client";

import { ChevronDownIcon, SlidersHorizontalIcon } from "lucide-react";
import { useId } from "react";

import {
  type TaskListOptions,
  TASK_PERIOD_LABELS,
  TASK_PERIODS,
  TASK_SORT_CHOICES,
  TASK_STATUS_LABELS,
  TASK_STATUS_ORDER,
  TaskPeriods,
  taskStatusSchema,
} from "../../../entities/task";
import { Button } from "../../../shared/ui/button";
import { Label } from "../../../shared/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "../../../shared/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../shared/ui/select";
import { TASKS_FILTER_ALL_STATUSES } from "../config/tasks-filter.constants";
import { TasksFilterRules } from "../model";
import { TasksAssigneeFilter } from "./tasks-assignee-filter";

type TasksViewOptionsProps = {
  options: TaskListOptions;
  onOptionsChange: (options: TaskListOptions) => void;
  // The board has no status option: its columns are the statuses.
  canFilterByStatus: boolean;
};

// The pull-down that holds Status, Assignee, Sort and Period; what differs from the defaults also shows as chips.
export const TasksViewOptions = ({ options, onOptionsChange, canFilterByStatus }: TasksViewOptionsProps) => {
  const statusId = useId();
  const sortId = useId();
  const periodId = useId();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type="button" variant="ghost" aria-label="View options" className="h-8 gap-1 px-2">
          <SlidersHorizontalIcon aria-hidden="true" />
          <ChevronDownIcon aria-hidden="true" className="size-3.5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-3">
        <div className="grid grid-cols-[4.5rem_minmax(0,1fr)] items-center gap-x-2 gap-y-2">
          {canFilterByStatus && (
            <>
              <Label htmlFor={statusId}>Status</Label>
              <Select
                value={options.status ?? TASKS_FILTER_ALL_STATUSES}
                onValueChange={(value) => {
                  const status = taskStatusSchema.safeParse(value).data;

                  onOptionsChange(TasksFilterRules.change(options, { status }));
                }}
              >
                <SelectTrigger id={statusId} className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value={TASKS_FILTER_ALL_STATUSES}>All statuses</SelectItem>
                  {TASK_STATUS_ORDER.map((status) => (
                    <SelectItem key={status} value={status}>{TASK_STATUS_LABELS[status]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </>
          )}
          <TasksAssigneeFilter
            assignee={options.assignee}
            onAssigneeChange={(assignee) => onOptionsChange(TasksFilterRules.change(options, { assignee }))}
          />
          <Label htmlFor={sortId}>Sort</Label>
          <Select
            value={TasksFilterRules.sortValue(options)}
            onValueChange={(value) => {
              const choice = TASK_SORT_CHOICES.find((candidate) => TasksFilterRules.sortValue(candidate) === value);

              if (choice !== undefined) onOptionsChange(TasksFilterRules.change(options, choice));
            }}
          >
            <SelectTrigger id={sortId} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TASK_SORT_CHOICES.map((choice) => (
                <SelectItem key={TasksFilterRules.sortValue(choice)} value={TasksFilterRules.sortValue(choice)}>
                  {choice.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Label htmlFor={periodId}>Period</Label>
          <Select
            value={options.period}
            onValueChange={(value) => {
              onOptionsChange(TasksFilterRules.change(options, { period: TaskPeriods.read(value) }));
            }}
          >
            <SelectTrigger id={periodId} className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {TASK_PERIODS.map((period) => (
                <SelectItem key={period} value={period}>{TASK_PERIOD_LABELS[period]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="self-end"
          onClick={() => onOptionsChange(TasksFilterRules.resetViewOptions(options))}
        >
          Reset
        </Button>
      </PopoverContent>
    </Popover>
  );
};
