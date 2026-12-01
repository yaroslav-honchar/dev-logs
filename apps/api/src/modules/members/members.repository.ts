import type { Member } from "@packages/contract";

import { paginationSortOrderSchema } from "@packages/contract";
import { asc, between, count, desc, eq } from "drizzle-orm";
import { inject, injectable } from "inversify";

import type { MembersListQuery, MembersListResult, NameLengthRange, NewMember } from "./members.types";

import { DbAdapter } from "../../db/db.adapter";
import { isUniqueConstraintViolation } from "../../db/db.errors";
import { alphabetSortKey } from "../../db/db.functions";
import { LikePattern } from "../../db/db.like-pattern";
import { members } from "../../db/schema";
import { MemberNameTakenError } from "./members.errors";

const memberColumns = { id: members.id, name: members.name, createdAt: members.createdAt };

@injectable()
export class MembersRepository {
  constructor(@inject(DbAdapter) private readonly database: DbAdapter) {}

  async list({ page, perPage, sortOrder, search }: MembersListQuery): Promise<MembersListResult> {
    const where = search === undefined ? undefined : new LikePattern(search).matches(members.name);
    const direction = sortOrder === paginationSortOrderSchema.enum.asc ? asc : desc;

    const [items, [total]] = await Promise.all([
      this.database.client
        .select(memberColumns)
        .from(members)
        .where(where)
        .orderBy(direction(alphabetSortKey(members.name)), direction(members.id))
        .limit(perPage)
        .offset((page - 1) * perPage),
      this.database.client.select({ total: count() }).from(members).where(where),
    ]);

    return { items, itemCount: total?.total ?? 0 };
  }

  async findById(id: string): Promise<Member | undefined> {
    const [member] = await this.database.client.select(memberColumns).from(members).where(eq(members.id, id));
    return member;
  }

  // One lookup on the unique index.
  async findByNormalizedName(nameNormalized: string): Promise<Member | undefined> {
    const [member] = await this.database.client
      .select(memberColumns)
      .from(members)
      .where(eq(members.nameNormalized, nameNormalized));

    return member;
  }

  // Members whose name has a length in the range, in alphabet order (the order of equally near suggestions).
  findByNameLength({ min, max }: NameLengthRange): Promise<Member[]> {
    return this.database.client
      .select(memberColumns)
      .from(members)
      .where(between(members.nameLength, min, max))
      .orderBy(asc(alphabetSortKey(members.name)), asc(members.id));
  }

  // Throws MemberNameTakenError when the unique index refuses the name (a concurrent create won the race).
  async create(member: NewMember): Promise<Member> {
    try {
      await this.database.client.insert(members).values(member);
    } catch (error) {
      if (!isUniqueConstraintViolation(error)) throw error;

      const existing = await this.findByNormalizedName(member.nameNormalized);
      if (!existing) throw error;

      throw new MemberNameTakenError(existing);
    }

    return { id: member.id, name: member.name, createdAt: member.createdAt };
  }
}
