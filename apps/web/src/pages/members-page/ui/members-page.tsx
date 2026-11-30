"use client";

import { MemberListBody, MemberListSearch } from "../../../entities/member";
import { MemberCreateButton } from "../../../features/member-create";
import { PageContent, PageHeader } from "../../../shared/ui/page-header";
import { useMemberListOptions } from "../model/use-member-list-options";

export const MembersPage = () => {
  const [options, setOptions] = useMemberListOptions();

  return (
    <PageContent>
      <PageHeader
        title="Team members"
        actions={(
          <>
            <MemberListSearch options={options} onOptionsChange={setOptions} />
            <MemberCreateButton />
          </>
        )}
      />
      <section aria-label="Team members" className="flex flex-1 flex-col">
        <MemberListBody options={options} onOptionsChange={setOptions} />
      </section>
    </PageContent>
  );
};
