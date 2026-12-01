import type { Member, MemberCreateInput, MemberListInput, MemberPage } from "@packages/contract";

import { inject, injectable } from "inversify";
import { v7 } from "uuid";

import type { Clock } from "../../shared/clock/clock";

import { CLOCK_TOKEN } from "../../shared/clock/clock.tokens";
import { NotFoundError } from "../../shared/errors/not-found.error";
import { PaginationMeta } from "../../shared/pagination/pagination-meta";
import { MemberNameMatcher } from "./member-name.matcher";
import { MEMBER_SUBJECT } from "./members.constants";
import { MemberNameTakenError, SimilarMembersError } from "./members.errors";
import { MembersRepository } from "./members.repository";

@injectable()
export class MembersService {
  constructor(
    @inject(MembersRepository) private readonly repository: MembersRepository,
    @inject(CLOCK_TOKEN) private readonly clock: Clock,
    @inject(MemberNameMatcher) private readonly nameMatcher: MemberNameMatcher,
  ) {}

  async list(input: MemberListInput): Promise<MemberPage> {
    const { items, itemCount } = await this.repository.list(input);
    return { data: items, meta: new PaginationMeta({ page: input.page, perPage: input.perPage, itemCount }) };
  }

  async get(id: string): Promise<Member> {
    const member = await this.repository.findById(id);
    if (!member) throw new NotFoundError(MEMBER_SUBJECT);

    return member;
  }

  async create(input: MemberCreateInput): Promise<Member> {
    const name = input.name.trim();
    const nameNormalized = this.nameMatcher.normalize(name);

    const duplicate = await this.repository.findByNormalizedName(nameNormalized);
    if (duplicate) throw new MemberNameTakenError(duplicate);

    if (!input.confirmSimilar) {
      const candidates = await this.repository.findByNameLength(this.nameMatcher.similarLengthRange(nameNormalized));
      const similar = this.nameMatcher.findSimilar(nameNormalized, candidates);
      if (similar.length > 0) throw new SimilarMembersError(similar);
    }

    return this.repository.create({
      id: v7(),
      name,
      nameNormalized,
      nameLength: this.nameMatcher.lengthOf(nameNormalized),
      createdAt: this.clock.now().toISOString(),
    });
  }
}
