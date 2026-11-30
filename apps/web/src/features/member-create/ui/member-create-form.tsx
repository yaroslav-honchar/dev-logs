"use client";

import type { Member } from "@packages/contract";
import type { ReactNode } from "react";

import { useId, useRef, useState } from "react";

import { MemberName } from "../../../entities/member";
import { Alert, AlertDescription } from "../../../shared/ui/alert";
import { Button } from "../../../shared/ui/button";
import { Input } from "../../../shared/ui/input";
import { Label } from "../../../shared/ui/label";
import { useCreateMember } from "../api/member-create.mutation";
import { MEMBER_CREATE_SAVE_ERROR } from "../config/member-create.constants";
import { MemberNameHint } from "../model/member-name-hint";

type MemberCreateFormProps = {
  label: string;
  onCreated?: (member: Member) => void;
  renderPick?: (member: Member) => ReactNode;
};

export const MemberCreateForm = ({
  label,
  onCreated,
  renderPick,
}: MemberCreateFormProps) => {
  const mutation = useCreateMember();
  const outcome = mutation.data;

  const [name, setName] = useState("");
  const [hint, setHint] = useState<string>();
  const fieldId = useId();
  const hintId = `${fieldId}-hint`;
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmedName = name.trim();

  const submit = (confirmSimilar: boolean) => {
    const found = MemberNameHint.check(name);

    setHint(found);

    if (found !== undefined) {
      inputRef.current?.focus();
      return;
    }

    mutation.mutate(
      { name, confirmSimilar },
      {
        onSuccess: (result) => {
          if (result.kind !== "created") return;
          setName("");
          onCreated?.(result.member);
        },
      },
    );
  };

  return (
    <form
      className="flex flex-col gap-3"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit(false);
      }}
    >
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={fieldId} className="type-callout font-semibold">
          {label}
        </Label>
        <div className="flex gap-2">
          <Input
            id={fieldId}
            ref={inputRef}
            value={name}
            autoComplete="off"
            aria-invalid={hint !== undefined}
            aria-describedby={hint === undefined ? undefined : hintId}
            onChange={(event) => {
              setName(event.target.value);
              setHint(undefined);
              mutation.reset();
            }}
          />
          <Button type="submit" variant="default" disabled={mutation.isPending}>
            {mutation.isPending ? "Adding…" : "Add member"}
          </Button>
        </div>
        <p
          id={hintId}
          aria-live="polite"
          className="text-destructive type-callout empty:hidden"
        >
          {hint}
        </p>
      </div>
      {outcome?.kind === "created" && (
        <p role="status" className="type-body">
          {"Added "}
          <MemberName member={outcome.member} />.
        </p>
      )}
      {outcome?.kind === "taken" && (
        <Alert>
          <AlertDescription>
            <p>This name is taken. The member already exists:</p>
            <PickList members={[outcome.existing]} renderPick={renderPick} />
          </AlertDescription>
        </Alert>
      )}
      {outcome?.kind === "similar" && (
        <Alert>
          <AlertDescription>
            <p>
              {`Similar members already exist. Pick one, or add “${trimmedName}” anyway:`}
            </p>
            <PickList members={outcome.suggestions} renderPick={renderPick} />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={mutation.isPending}
              onClick={() => submit(true)}
            >
              {`Add “${trimmedName}” anyway`}
            </Button>
          </AlertDescription>
        </Alert>
      )}
      {outcome?.kind === "failed" && (
        <Alert variant="destructive">
          <AlertDescription>{outcome.message}</AlertDescription>
        </Alert>
      )}
      {mutation.isError && (
        <Alert variant="destructive">
          <AlertDescription>{MEMBER_CREATE_SAVE_ERROR}</AlertDescription>
        </Alert>
      )}
    </form>
  );
};

const PickList = ({
  members,
  renderPick,
}: {
  members: readonly Member[];
  renderPick?: (member: Member) => ReactNode;
}) => {
  return (
    <ul className="my-2 flex flex-col gap-1">
      {members.map((member) => (
        <li key={member.id} className="flex items-center justify-between gap-3">
          <MemberName member={member} />
          {renderPick?.(member)}
        </li>
      ))}
    </ul>
  );
};
