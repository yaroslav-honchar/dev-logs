"use client";

import { MemberList } from "../../../entities/member";
import { MemberCreateForm } from "../../../features/member-create";
import { useMemberListOptions } from "../model/use-member-list-options";

export function MembersPage() {
  const [options, setOptions] = useMemberListOptions();
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 p-6">
      <h1 className="text-xl font-semibold">Team members</h1>
      <MemberList options={options} onOptionsChange={setOptions} />
      <section aria-labelledby="add-member-heading" className="flex flex-col gap-3">
        <h2 id="add-member-heading" className="text-base font-semibold">Add a member</h2>
        <MemberCreateForm label="Name" />
      </section>
    </main>
  );
}
