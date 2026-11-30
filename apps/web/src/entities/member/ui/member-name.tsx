import type { Member } from "@packages/contract";

// Names are user text: rendered as text, long unbroken names wrap instead of widening the page.
export function MemberName({ member }: { member: Pick<Member, "name"> }) {
  return <span className="font-medium break-words">{member.name}</span>;
}
