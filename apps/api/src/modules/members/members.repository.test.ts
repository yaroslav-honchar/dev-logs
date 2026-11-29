import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { MembersListQuery, NewMember } from "./members.types";

import { ConfigService } from "../../config/config.service";
import { DbAdapter } from "../../db/db.adapter";
import { MemberNameMatcher } from "./member-name.matcher";
import { MemberNameTakenError } from "./members.errors";
import { MembersRepository } from "./members.repository";

const TIMESTAMP = "2026-01-01T10:00:00.000Z";
const matcher = new MemberNameMatcher();
function newMember(id: string, name: string): NewMember {
  const nameNormalized = matcher.normalize(name);
  return { id, name, nameNormalized, nameLength: matcher.lengthOf(nameNormalized), createdAt: TIMESTAMP };
}

const defaultQuery: MembersListQuery = { page: 1, perPage: 10, sortKey: "name", sortOrder: "asc" };

describe("MembersRepository", () => {
  let directory: string;
  let database: DbAdapter;
  let repository: MembersRepository;
  let nextId: number;

  beforeEach(async () => {
    nextId = 0;
    directory = mkdtempSync(join(tmpdir(), "devlog-members-repo-test-"));
    database = new DbAdapter(new ConfigService({
      OPENAI_API_KEY: "test",
      API_HOST: "127.0.0.1",
      API_PORT: "4000",
      DATABASE_PATH: join(directory, "test.db"),
    }));
    await database.migrate();
    repository = new MembersRepository(database);
  });

  afterEach(() => {
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });

  async function addMembers(...names: string[]): Promise<void> {
    for (const name of names) {
      await repository.create(newMember(`id-${String(nextId).padStart(2, "0")}`, name));
      nextId += 1;
    }
  }

  async function listNames(query: Partial<MembersListQuery> = {}): Promise<string[]> {
    const { items } = await repository.list({ ...defaultQuery, ...query });
    return items.map((member) => member.name);
  }

  describe("list", () => {
    it("returns nothing for an empty table", async () => {
      expect(await repository.list(defaultQuery)).toEqual({ items: [], itemCount: 0 });
    });

    it("sorts A to Z ignoring letter case", async () => {
      await addMembers("boris", "Charlie", "anna", "Bob");

      expect(await listNames()).toEqual(["anna", "Bob", "boris", "Charlie"]);
    });

    it("sorts Ukrainian names ignoring letter case, and Z to A when asked", async () => {
      await addMembers("олена", "Андрій", "Борис", "Петро");

      expect(await listNames()).toEqual(["Андрій", "Борис", "олена", "Петро"]);
      expect(await listNames({ sortOrder: "desc" })).toEqual(["Петро", "олена", "Борис", "Андрій"]);
    });

    it("sorts by the alphabet: і, ї, є, ґ in place, Ukrainian before Latin, both directions", async () => {
      await addMembers("Олена", "Anna", "Іван", "Ґанок", "Гора", "Єва", "Ела");

      expect(await listNames()).toEqual(["Гора", "Ґанок", "Ела", "Єва", "Іван", "Олена", "Anna"]);
      expect(await listNames({ sortOrder: "desc" })).toEqual(["Anna", "Олена", "Іван", "Єва", "Ела", "Ґанок", "Гора"]);
    });

    it("puts a name that starts with a digit after the letters, both directions", async () => {
      await addMembers("7even", "Anna", "Олена", "1st");

      expect(await listNames()).toEqual(["Олена", "Anna", "1st", "7even"]);
      expect(await listNames({ sortOrder: "desc" })).toEqual(["7even", "1st", "Anna", "Олена"]);
    });

    it("puts space, hyphen and apostrophe before letters", async () => {
      await addMembers("Anna Maria", "Annabel", "Anna-Lee", "Anna", "Anna'o");

      expect(await listNames()).toEqual(["Anna", "Anna Maria", "Anna-Lee", "Anna'o", "Annabel"]);
    });

    it("returns each page without repeats or gaps, and counts every member", async () => {
      await addMembers("Anna", "Boris", "Chris", "Dana", "Eve");

      const first = await repository.list({ ...defaultQuery, perPage: 2, page: 1 });
      const third = await repository.list({ ...defaultQuery, perPage: 2, page: 3 });
      const beyond = await repository.list({ ...defaultQuery, perPage: 2, page: 4 });

      expect(first.items.map((member) => member.name)).toEqual(["Anna", "Boris"]);
      expect(third.items.map((member) => member.name)).toEqual(["Eve"]);
      expect(beyond.items).toEqual([]);
      expect([first.itemCount, third.itemCount, beyond.itemCount]).toEqual([5, 5, 5]);
    });

    describe("search", () => {
      beforeEach(async () => {
        await addMembers("Anna", "Joanne", "Boris");
      });

      it("finds a substring anywhere in the name, ignoring letter case", async () => {
        const result = await repository.list({ ...defaultQuery, search: "ANN" });

        expect(result.items.map((member) => member.name)).toEqual(["Anna", "Joanne"]);
        expect(result.itemCount).toBe(2);
      });

      it("counts only the matches and pages them", async () => {
        const result = await repository.list({ ...defaultQuery, search: "ann", perPage: 1, page: 2 });

        expect(result.items.map((member) => member.name)).toEqual(["Joanne"]);
        expect(result.itemCount).toBe(2);
      });

      it("treats the three apostrophes as one character, keeping each name as stored", async () => {
        await addMembers("Мар'яна", "Дар’яна", "Ілʼко", "Марина");

        for (const apostrophe of ["'", "’", "ʼ"]) {
          expect(await listNames({ search: apostrophe })).toEqual(["Дар’яна", "Ілʼко", "Мар'яна"]);
          expect(await listNames({ search: `Мар${apostrophe}я` })).toEqual(["Мар'яна"]);
          expect(await listNames({ search: `ДАР${apostrophe}` })).toEqual(["Дар’яна"]);
        }
      });

      it("keeps a quote-shaped search a plain text", async () => {
        expect(await listNames({ search: "'; DROP TABLE members; --" })).toEqual([]);
        expect(await listNames()).toEqual(["Anna", "Boris", "Joanne"]);
      });

      it("lists everyone when there is no search", async () => {
        expect(await listNames({ search: undefined })).toEqual(["Anna", "Boris", "Joanne"]);
      });

      it("treats %, _ and \\ as plain characters", async () => {
        await addMembers("100%", "a_b", "back\\slash");

        expect(await listNames({ search: "%" })).toEqual(["100%"]);
        expect(await listNames({ search: "_" })).toEqual(["a_b"]);
        expect(await listNames({ search: "\\" })).toEqual(["back\\slash"]);
      });

      it("ignores letter case for Ukrainian names", async () => {
        await addMembers("ОЛЕНА", "Київ", "ҐАНОК");

        expect(await listNames({ search: "оле" })).toEqual(["ОЛЕНА"]);
        expect(await listNames({ search: "ОЛЕ" })).toEqual(["ОЛЕНА"]);
        expect(await listNames({ search: "київ" })).toEqual(["Київ"]);
        expect(await listNames({ search: "ґанок" })).toEqual(["ҐАНОК"]);
      });
    });
  });

  describe("findById", () => {
    it("returns the member with its id, name and created date only", async () => {
      await addMembers("Anna");

      expect(await repository.findById("id-00")).toEqual({ id: "id-00", name: "Anna", createdAt: TIMESTAMP });
    });

    it("returns undefined for an unknown id", async () => {
      expect(await repository.findById("missing")).toBeUndefined();
    });
  });

  describe("findByNormalizedName", () => {
    it("finds the member by the normalised name and nothing for another", async () => {
      await addMembers("Anna", "Олена");

      expect((await repository.findByNormalizedName("anna"))?.id).toBe("id-00");
      expect((await repository.findByNormalizedName("олена"))?.id).toBe("id-01");
      expect(await repository.findByNormalizedName("Anna")).toBeUndefined();
      expect(await repository.findByNormalizedName("ann")).toBeUndefined();
    });
  });

  describe("findByNameLength", () => {
    it("returns the members with a name length in the range, alphabet order, and no others", async () => {
      await addMembers("Boris", "Ana", "Annabelle", "Anna", "Олена", "Al", "Maximilian");

      const names = async (min: number, max: number) =>
        (await repository.findByNameLength({ min, max })).map((member) => member.name);

      expect(await names(3, 5)).toEqual(["Олена", "Ana", "Anna", "Boris"]);
      expect(await names(2, 2)).toEqual(["Al"]);
      expect(await names(20, 30)).toEqual([]);
    });

    it("counts letters, so a name with a surrogate pair has its letter count", async () => {
      await addMembers("😀a");

      expect((await repository.findByNameLength({ min: 2, max: 2 })).map((member) => member.name)).toEqual(["😀a"]);
    });
  });

  describe("create", () => {
    it("returns the member in the API's shape", async () => {
      expect(await repository.create(newMember("x", "Anna"))).toEqual({ id: "x", name: "Anna", createdAt: TIMESTAMP });
    });

    it("answers MemberNameTakenError with the existing member when the unique index refuses", async () => {
      await addMembers("Anna");

      const failure = await repository.create(newMember("other", "ANNA")).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(MemberNameTakenError);
      expect((failure as MemberNameTakenError).data).toEqual({
        member: { id: "id-00", name: "Anna", createdAt: TIMESTAMP },
      });
    });

    it("refuses a duplicate that differs only in the case of non-ASCII letters", async () => {
      await addMembers("Олена");

      await expect(repository.create(newMember("other", "олена"))).rejects.toBeInstanceOf(MemberNameTakenError);
    });

    it.each(["Мар’яна", "Марʼяна"])("refuses %j when the same name with another apostrophe exists", async (name) => {
      await addMembers("Мар'яна");

      const failure = await repository.create(newMember("other", name)).catch((error: unknown) => error);

      expect(failure).toBeInstanceOf(MemberNameTakenError);
      expect((failure as MemberNameTakenError).data).toEqual({
        member: { id: "id-00", name: "Мар'яна", createdAt: TIMESTAMP },
      });
    });

    it("lets any other failure through unchanged", async () => {
      await addMembers("Anna");

      const failure = await repository.create(newMember("id-00", "Boris")).catch((error: unknown) => error);

      expect(failure).not.toBeInstanceOf(MemberNameTakenError);
      expect(failure).toBeInstanceOf(Error);
    });
  });
});
