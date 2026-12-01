import type { Member, MemberListInput } from "@packages/contract";

import { memberListInputSchema } from "@packages/contract";
import { beforeEach, describe, expect, it } from "vitest";

import type { MembersListQuery, MembersListResult, NameLengthRange, NewMember } from "./members.types";

import { NotFoundError } from "../../shared/errors/not-found.error";
import { MemberNameMatcher } from "./member-name.matcher";
import { MemberNameTakenError, SimilarMembersError } from "./members.errors";
import { type MembersRepository } from "./members.repository";
import { MembersService } from "./members.service";

// A class with private members cannot be `implements`-ed, so the fake implements its public shape.
class FakeMembersRepository implements Pick<MembersRepository, keyof MembersRepository> {
  readonly members = new Map<string, NewMember>();
  listQuery: MembersListQuery | undefined;
  listResult: MembersListResult = { items: [], itemCount: 0 };

  list(query: MembersListQuery): Promise<MembersListResult> {
    this.listQuery = query;
    return Promise.resolve(this.listResult);
  }

  findById(id: string): Promise<Member | undefined> {
    return Promise.resolve(this.toMember(this.members.get(id)));
  }

  findByNormalizedName(nameNormalized: string): Promise<Member | undefined> {
    const found = [...this.members.values()].find((member) => member.nameNormalized === nameNormalized);
    return Promise.resolve(this.toMember(found));
  }

  findByNameLength(range: NameLengthRange): Promise<Member[]> {
    const found = [...this.members.values()]
      .filter((member) => member.nameLength >= range.min && member.nameLength <= range.max)
      .sort((first, second) => first.nameNormalized.localeCompare(second.nameNormalized));

    return Promise.resolve(found.map((member) => this.toMember(member) as Member));
  }

  create(member: NewMember): Promise<Member> {
    this.members.set(member.id, member);
    return Promise.resolve(this.toMember(member) as Member);
  }

  private toMember(member: NewMember | undefined): Member | undefined {
    return member && { id: member.id, name: member.name, createdAt: member.createdAt };
  }
}

const UNKNOWN_ID = "01990000-0000-7000-8000-000000000000";
const START = new Date("2026-01-01T10:00:00.000Z");

describe("MembersService", () => {
  let repository: FakeMembersRepository;
  let service: MembersService;

  const create = (name: string, confirmSimilar = false) => service.create({ name, confirmSimilar });

  beforeEach(() => {
    repository = new FakeMembersRepository();
    service = new MembersService(
      repository as unknown as MembersRepository,
      { now: () => START },
      new MemberNameMatcher(),
    );
  });

  describe("create", () => {
    it("creates a member with a server-made id and the clock's date", async () => {
      const member = await create("Anna");

      expect(member.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[0-9a-f]{4}-[0-9a-f]{12}$/);
      expect(member).toMatchObject({ name: "Anna", createdAt: START.toISOString() });
      expect(await service.get(member.id)).toEqual(member);
    });

    it("stores the name trimmed", async () => {
      expect((await create("  Anna  ")).name).toBe("Anna");
    });

    it("gives every member its own id", async () => {
      expect((await create("Anna")).id).not.toBe((await create("Boris")).id);
    });

    it.each(["anna", " ANNA ", "Anna"])("refuses the exact duplicate %j and points to the existing member", async (name) => {
      const anna = await create("Anna");

      const failure = await create(name).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(MemberNameTakenError);
      expect((failure as MemberNameTakenError).data).toEqual({ member: anna });
      expect(repository.members.size).toBe(1);
    });

    it("refuses an exact duplicate ignoring case in Ukrainian", async () => {
      const olena = await create("Олена");

      const failure = await create("олена").catch((error: unknown) => error);

      expect((failure as MemberNameTakenError).data).toEqual({ member: olena });
    });

    it("never lets the confirmation override an exact duplicate", async () => {
      await create("Anna");

      await expect(create("anna", true)).rejects.toBeInstanceOf(MemberNameTakenError);
      expect(repository.members.size).toBe(1);
    });

    it("answers a close name with the similar members and creates nothing", async () => {
      const anna = await create("Anna");
      await create("Boris");

      for (const name of ["Ana", " anya ", "Annaaa"]) {
        const failure = await create(name).catch((error: unknown) => error);

        expect(failure).toBeInstanceOf(SimilarMembersError);
        expect((failure as SimilarMembersError).data).toEqual({ suggestions: [anna] });
      }
      expect(repository.members.size).toBe(2);
    });

    it("finds close names among Ukrainian letters", async () => {
      const olena = await create("Олена");

      const failure = await create("олёна").catch((error: unknown) => error);

      expect((failure as SimilarMembersError).data).toEqual({ suggestions: [olena] });
    });

    it("stores the normalised name and its length with the member", async () => {
      const member = await create("  ОЛЕНА ");

      expect(repository.members.get(member.id)).toMatchObject({ name: "ОЛЕНА", nameNormalized: "олена", nameLength: 5 });
    });

    it("suggests at most 5 members, the nearest first and alphabetical among equals", async () => {
      for (const name of ["Mare", "Mara11", "Mari", "Marc", "Mark", "Mara1", "Mar"]) await create(name, true);

      const failure = await create("Mara").catch((error: unknown) => error);

      expect((failure as SimilarMembersError).data?.suggestions.map((member) => member.name)).toEqual([
        "Mar",
        "Mara1",
        "Marc",
        "Mare",
        "Mari",
      ]);
    });

    it("suggests a name two letters away and creates one three letters away at once", async () => {
      const anna = await create("Anna");

      const failure = await create("Anxy").catch((error: unknown) => error);

      expect((failure as SimilarMembersError).data).toEqual({ suggestions: [anna] });

      expect((await create("Axyz")).name).toBe("Axyz");
      expect((await create("Xnnaxy")).name).toBe("Xnnaxy");
    });

    it.each(["Мар’яна", "Марʼяна", " мар'яна "])("refuses %j as the exact duplicate of a name with another apostrophe", async (name) => {
      const existing = await create("Мар'яна");

      const failure = await create(name, true).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(MemberNameTakenError);
      expect((failure as MemberNameTakenError).data).toEqual({ member: existing });
    });

    it("creates a distant name at once", async () => {
      await create("Anna");
      await create("Boris");

      const member = await create("Andrew");

      expect(member.name).toBe("Andrew");
      expect(repository.members.size).toBe(3);
    });

    it("creates a close name when confirmed, next to the existing member", async () => {
      await create("Anna");

      const member = await create("Ana", true);

      expect(member.name).toBe("Ana");
      expect([...repository.members.values()].map((existing) => existing.name)).toEqual(["Anna", "Ana"]);
    });
  });

  describe("get", () => {
    it("returns the member", async () => {
      const anna = await create("Anna");

      expect(await service.get(anna.id)).toEqual(anna);
    });

    it("throws NotFoundError for an unknown id", async () => {
      await expect(service.get(UNKNOWN_ID)).rejects.toThrow(new NotFoundError("Member"));
    });
  });

  describe("list", () => {
    it("passes the query on and builds the page meta", async () => {
      const anna = await create("Anna");
      repository.listResult = { items: [anna], itemCount: 5 };
      const input: MemberListInput = memberListInputSchema.parse({ page: "2", perPage: "2", search: " ann " });

      const page = await service.list(input);

      expect(repository.listQuery).toEqual(input);
      expect(page.data).toEqual([anna]);
      expect(page.meta).toEqual({
        page: 2,
        perPage: 2,
        itemCount: 5,
        pageCount: 3,
        hasPreviousPage: true,
        hasNextPage: true,
      });
    });

    it("answers an empty list with zero counts", async () => {
      const page = await service.list(memberListInputSchema.parse({}));

      expect(page.data).toEqual([]);
      expect(page.meta).toMatchObject({ itemCount: 0, pageCount: 0, hasNextPage: false });
    });
  });
});
