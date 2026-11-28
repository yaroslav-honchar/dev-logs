import { oc } from "@orpc/contract";

import { membersContract } from "./contracts/members.contract";
import { tasksContract } from "./contracts/tasks.contract";

export const contract = oc.router({
  tasks: tasksContract,
  members: membersContract,
});
