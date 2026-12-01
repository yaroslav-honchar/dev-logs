import { ContainerModule } from "inversify";
import OpenAI from "openai";

import { ConfigService } from "../../config/config.service";
import { DailyPlanPrompt } from "./agents/daily-plan/prompt";
import { DailyPlanService } from "./agents/daily-plan/service";
import { TaskDecompositionPrompt } from "./agents/task-decomposition/prompt";
import { TaskDecompositionService } from "./agents/task-decomposition/service";
import { TaskImprovementPrompt } from "./agents/task-improvement/prompt";
import { TaskImprovementService } from "./agents/task-improvement/service";
import { AiRouter } from "./ai.router";
import { LLM_CLIENT_TOKEN, OPENAI_SDK_TOKEN } from "./llm/llm.tokens";
import { OpenAiLlmClient } from "./llm/openai.llm-client";
import { AgentIssueFormatter } from "./runtime/agent-issue.formatter";
import { AgentRuntime } from "./runtime/agent.runtime";

export const aiModule = new ContainerModule(({ bind }) => {
  // The key reaches the SDK here and nowhere else. No SDK retries: the runtime's limits bound every run.
  bind(OPENAI_SDK_TOKEN)
    .toDynamicValue((context) => new OpenAI({ apiKey: context.get(ConfigService).get("OPENAI_API_KEY"), maxRetries: 0 }))
    .inSingletonScope();
  bind(LLM_CLIENT_TOKEN).to(OpenAiLlmClient).inSingletonScope();
  bind(AgentIssueFormatter).toSelf().inSingletonScope();
  bind(AgentRuntime).toSelf().inSingletonScope();
  bind(TaskImprovementPrompt).toSelf().inSingletonScope();
  bind(TaskImprovementService).toSelf().inSingletonScope();
  bind(TaskDecompositionPrompt).toSelf().inSingletonScope();
  bind(TaskDecompositionService).toSelf().inSingletonScope();
  bind(DailyPlanPrompt).toSelf().inSingletonScope();
  bind(DailyPlanService).toSelf().inSingletonScope();
  bind(AiRouter).toSelf().inSingletonScope();
});
