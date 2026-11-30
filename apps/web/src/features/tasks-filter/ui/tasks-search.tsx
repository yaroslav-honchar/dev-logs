"use client";

import { SearchIcon } from "lucide-react";
import { useId, useState } from "react";

import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { TasksFilterRules } from "../model";

type TasksSearchProps = {
  search?: string;
  onSearch: (search: string | undefined) => void;
};

// No button: Enter searches; emptying the field shows the whole list again at once.
export const TasksSearch = ({ search, onSearch }: TasksSearchProps) => {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const [draft, setDraft] = useState(search ?? "");

  const hint = TasksFilterRules.searchHint(draft);

  return (
    <form
      role="search"
      className="relative w-full sm:w-[200px]"
      onSubmit={(event) => {
        event.preventDefault();
        if (hint === undefined) onSearch(TasksFilterRules.searchFromDraft(draft));
      }}
    >
      <Label htmlFor={fieldId} className="sr-only">Search tasks by title or description</Label>
      <SearchIcon aria-hidden="true" className="text-muted-foreground pointer-events-none absolute top-1/2 left-2 size-4 -translate-y-1/2" />
      <Input
        id={fieldId}
        type="search"
        value={draft}
        placeholder="Search"
        className="h-8 pl-8"
        aria-invalid={hint !== undefined}
        aria-describedby={hint === undefined ? undefined : hintId}
        onChange={(event) => {
          setDraft(event.target.value);
          if (event.target.value === "" && search !== undefined) onSearch(undefined);
        }}
      />
      {hint !== undefined && (
        <p id={hintId} role="alert" className="text-destructive bg-popover absolute top-full right-0 z-10 mt-1 w-64 rounded-md border p-2 type-callout">
          {hint}
        </p>
      )}
    </form>
  );
};
