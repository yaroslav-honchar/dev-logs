"use client";

import { useId, useState } from "react";

import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { TasksFilterRules } from "../model";

export function TasksSearch({ search, onSearch }: { search?: string; onSearch: (search: string | undefined) => void }) {
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const [draft, setDraft] = useState(search ?? "");
  const hint = TasksFilterRules.searchHint(draft);

  return (
    <form
      role="search"
      className="flex flex-col gap-1.5"
      onSubmit={(event) => {
        event.preventDefault();
        if (hint === undefined) onSearch(TasksFilterRules.searchFromDraft(draft));
      }}
    >
      <Label htmlFor={fieldId}>Search tasks</Label>
      <div className="flex items-center gap-2">
        <Input
          id={fieldId}
          type="search"
          value={draft}
          placeholder="Title or description"
          aria-invalid={hint !== undefined}
          aria-describedby={hint === undefined ? undefined : hintId}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button type="submit" variant="secondary" disabled={hint !== undefined}>Search</Button>
      </div>
      {hint !== undefined && <p id={hintId} role="alert" className="text-destructive text-sm">{hint}</p>}
    </form>
  );
}
