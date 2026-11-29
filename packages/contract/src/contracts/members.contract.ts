import { oc } from "@orpc/contract";
import { z } from "zod";

import {
  memberByIdInputSchema,
  memberCreateInputSchema,
  memberListInputSchema,
  memberPageSchema,
  memberSchema,
} from "../schemas/member";
import { notFoundError, validationError } from "./errors";

const memberNameTakenError = {
  status: 409,
  message: "A member with this name already exists",
  data: z.object({ member: memberSchema }),
} as const;

const memberSimilarError = {
  status: 409,
  message: "Members with a similar name already exist",
  data: z.object({ suggestions: z.array(memberSchema).min(1) }),
} as const;

export const membersContract = {
  list: oc
    .route({ method: "GET", path: "/members", summary: "List team members" })
    .errors({ BAD_REQUEST: validationError })
    .input(memberListInputSchema)
    .output(memberPageSchema),

  get: oc
    .route({ method: "GET", path: "/members/{id}", inputStructure: "detailed", summary: "Get a team member" })
    .errors({ BAD_REQUEST: validationError, NOT_FOUND: notFoundError })
    .input(memberByIdInputSchema)
    .output(memberSchema),

  create: oc
    .route({ method: "POST", path: "/members", successStatus: 201, summary: "Create a team member" })
    .errors({
      BAD_REQUEST: validationError,
      MEMBER_NAME_TAKEN: memberNameTakenError,
      SIMILAR_MEMBERS: memberSimilarError,
    })
    .input(memberCreateInputSchema)
    .output(memberSchema),
};
