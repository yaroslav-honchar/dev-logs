import type { Member, TaskCreateInput } from "@packages/contract";

import { memberListInputSchema, taskListInputSchema } from "@packages/contract";
import { inject, injectable } from "inversify";

import type { SeedResult, SeedSubtask } from "./seed.types";

import { MembersService } from "../modules/members";
import { TasksService } from "../modules/tasks";
import { SEED_MEMBER_NAMES, SEED_TASKS } from "./seed.constants";

// Fills an empty database with demo data through the services, so every rule of the API applies. The services cannot
// share one transaction, so a failure stops the run at the first error and leaves what was already written.
@injectable()
export class SeedService {
  constructor(
    @inject(MembersService) private readonly members: MembersService,
    @inject(TasksService) private readonly tasks: TasksService,
  ) {}

  // Returns undefined, without writing, when the database already has a member or a task.
  async run(): Promise<SeedResult | undefined> {
    if (await this.hasData()) return undefined;

    const memberIds = new Map<string, string>();
    for (const name of SEED_MEMBER_NAMES) {
      const member: Member = await this.members.create({ name, confirmSimilar: false });
      memberIds.set(member.name, member.id);
    }

    let subtaskCount = 0;
    for (const { subtasks = [], ...seedTask } of SEED_TASKS) {
      const parent = await this.tasks.create(this.toInput(seedTask, memberIds));
      for (const subtask of subtasks) {
        await this.tasks.create({ ...this.toInput(subtask, memberIds), parentId: parent.id });
        subtaskCount += 1;
      }
    }

    return { memberCount: memberIds.size, taskCount: SEED_TASKS.length, subtaskCount };
  }

  private async hasData(): Promise<boolean> {
    const [memberPage, taskPage] = await Promise.all([
      this.members.list(memberListInputSchema.parse({ perPage: 1 })),
      this.tasks.list(taskListInputSchema.parse({ perPage: 1 })),
    ]);

    return memberPage.meta.itemCount > 0 || taskPage.meta.itemCount > 0;
  }

  private toInput({ assignee, ...fields }: SeedSubtask, memberIds: Map<string, string>): TaskCreateInput {
    return { ...fields, assigneeId: assignee === undefined ? null : memberIds.get(assignee) };
  }
}
