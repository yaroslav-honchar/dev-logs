import type { Member } from "@packages/contract";

type MemberNameProps = {
  member: Pick<Member, "name">;
};

// Names are user text: rendered as text, long unbroken names wrap instead of widening the page.
export const MemberName = ({ member }: MemberNameProps) => {
  return <span className="font-medium wrap-anywhere">{member.name}</span>;
};
