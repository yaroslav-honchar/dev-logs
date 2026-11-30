import { ContainerModule } from "inversify";
import OpenAI from "openai";

import { ConfigService } from "../../config/config.service";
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
});
