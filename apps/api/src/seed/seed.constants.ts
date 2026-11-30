import type { SeedTask } from "./seed.types";

export const SEED_NOT_EMPTY_MESSAGE = "database is not empty, nothing seeded";
export const SEED_FAILED_MESSAGE
  = "Seeding failed and stopped at the first error. The services cannot share one transaction, so rows written before the error stay in the database: delete the database file and run the seed again.";

// Every write moves the clock one step on. The history is placed so that its last write happens at the moment the seed
// runs and the earlier ones lie before it (see `seedClockStart`).
export const SEED_CLOCK_STEP_MS = 60 * 60 * 1000;

export const SEED_MEMBER_NAMES = [
  "Олена Коваленко",
  "Andrii Melnyk",
  "Maria Bondar",
  "Тарас Шевчук",
  "Daniel Kowalski",
  "Соломія Лисенко",
] as const;

const [olena, andrii, maria, taras, daniel, solomiia] = SEED_MEMBER_NAMES;

export const SEED_TASKS: SeedTask[] = [
  {
    title: "Set up CI pipeline for the API",
    description: "Run lint, typecheck and unit tests on every pull request.\nCache the pnpm store between runs.\nFail the build on any warning.",
    status: "done",
    priority: "high",
    assignee: andrii,
    estimateMinutes: 240,
  },
  { title: "Add rate limiting to public endpoints", status: "done", priority: "medium", assignee: daniel, estimateMinutes: 90 },
  { title: "Оновити README з інструкцією запуску", status: "done", priority: "low", assignee: olena },
  {
    title: "Migrate task storage to the new schema",
    description: "Plan:\n1. Write the migration.\n2. Run it on a copy of the production data.\n3. Compare row counts before and after.",
    status: "in-progress",
    priority: "high",
    assignee: maria,
    estimateMinutes: 1500,
    subtasks: [
      { title: "Write the migration script", status: "done", priority: "high", assignee: maria, estimateMinutes: 480 },
      { title: "Dry run on a copy of the data", status: "in-progress", priority: "high", assignee: andrii, estimateMinutes: 30 },
      { title: "Update the rollback notes", status: "todo", priority: "medium" },
    ],
  },
  { title: "Fix duplicate notifications on task update", status: "in-progress", priority: "high", assignee: taras, estimateMinutes: 750 },
  {
    title: "Design the empty state for the task list",
    description: "Waiting for the illustration set from the design team.",
    status: "blocked",
    priority: "medium",
    assignee: solomiia,
    estimateMinutes: 960,
  },
  { title: "Review the pagination query plan", status: "in-progress", priority: "low", assignee: daniel },
  {
    title: "Release 1.2 checklist",
    description: "Everything that must be done before the release goes out.\n\nOwner: release manager.",
    status: "todo",
    priority: "high",
    assignee: olena,
    subtasks: [
      { title: "Freeze the feature branch", status: "todo", priority: "high", assignee: olena },
      { title: "Run the full regression pass", status: "blocked", priority: "high", assignee: taras, estimateMinutes: 2400 },
      { title: "Publish the release notes", status: "todo", priority: "medium", assignee: solomiia },
    ],
  },
  { title: "Add keyboard shortcuts to the board", status: "todo", priority: "low" },
  { title: "Дослідити повільний пошук по описах", status: "todo", priority: "medium", assignee: andrii },
  { title: "Document the error codes of the API", status: "todo", priority: "medium", assignee: maria },
  { title: "Replace the deprecated date helper", status: "blocked", priority: "low", assignee: daniel },
  { title: "Investigate flaky integration test", status: "in-progress", priority: "medium" },
  {
    title: "Prepare the onboarding guide for new engineers",
    description: "Cover local setup, the branching model, the review process and who to ask for what.",
    status: "todo",
    priority: "medium",
    assignee: solomiia,
    subtasks: [
      { title: "Describe the local setup", status: "done", priority: "medium", assignee: solomiia },
      { title: "Describe the review process", status: "todo", priority: "low" },
    ],
  },
  { title: "Audit third-party dependencies", status: "done", priority: "high", assignee: taras },
  { title: "Add dark mode screenshots to the docs", status: "done", priority: "low" },
  { title: "Reduce the bundle size of the task page", status: "todo", priority: "high", assignee: maria, estimateMinutes: 4800 },
  { title: "Fix the layout shift when filters load", status: "done", priority: "medium", assignee: solomiia },
  { title: "Збір відгуків після першого демо", status: "todo", priority: "low", assignee: olena },
  { title: "Set up error alerts for the API", status: "in-progress", priority: "high" },
  {
    title: "Improve the search results ordering",
    description: "Right now results come in creation order.\nTitle matches should come before description matches.",
    status: "todo",
    priority: "medium",
    assignee: andrii,
    subtasks: [
      { title: "Collect examples of bad ordering", status: "in-progress", priority: "low", assignee: andrii },
      { title: "Agree the ranking rule with the team", status: "todo", priority: "medium" },
      { title: "Cover the rule with tests", status: "todo", priority: "medium", assignee: daniel },
    ],
  },
  { title: "Rotate the staging credentials", status: "done", priority: "medium", assignee: daniel },
  { title: "Clean up unused feature flags", status: "todo", priority: "low" },
  { title: "Write a post-mortem for the Tuesday outage", status: "in-progress", priority: "medium", assignee: taras },
  { title: "Перевірити доступність форм з клавіатури", status: "todo", priority: "high", assignee: solomiia },
  { title: "Plan the next sprint", status: "done", priority: "low", assignee: olena },
];

// Each seeded member and task (subtasks included) reads the clock exactly once, in the services' `create`.
const SEED_SUBTASK_COUNT = SEED_TASKS.reduce((count, { subtasks = [] }) => count + subtasks.length, 0);
export const SEED_CLOCK_READ_COUNT = SEED_MEMBER_NAMES.length + SEED_TASKS.length + SEED_SUBTASK_COUNT;

// First clock moment for a run at `now`: the last read lands on `now`, so no seeded row is in the future.
export function seedClockStart(now: Date): Date {
  return new Date(now.getTime() - (SEED_CLOCK_READ_COUNT - 1) * SEED_CLOCK_STEP_MS);
}
