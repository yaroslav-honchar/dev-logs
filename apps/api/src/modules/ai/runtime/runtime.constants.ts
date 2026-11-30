// One model call waits at most this long for the provider (decision of 2026-11-30).
export const AGENT_CALL_TIMEOUT_MS = 30_000;

// Tool calls the runtime runs: the rest are refused with fixed feedback (a task text can talk a model into hundreds).
export const AGENT_MAX_TOOL_CALLS_PER_RESPONSE = 8;
export const AGENT_MAX_TOOL_CALLS_PER_RUN = 24;

// Notes of the trace come only from this vocabulary and from `<field path>:<issue code>` pairs.
export const AGENT_NOTE_OUTPUT_TRUNCATED = "output:truncated";
export const AGENT_NOTE_OUTPUT_EMPTY = "output:empty";
export const AGENT_NOTE_OUTPUT_INVALID_JSON = "output:invalid_json";
export const AGENT_NOTE_ARGUMENTS_INVALID_JSON = "arguments:invalid_json";
export const AGENT_NOTE_TOOL_UNKNOWN = "tool:unknown";
export const AGENT_NOTE_TOOL_LIMIT = "tool:limit";
export const AGENT_NOTE_TOOL_FAILED = "tool:failed";
export const AGENT_NOTE_LIMIT_TIME = "limit:time";
export const AGENT_NOTE_PROVIDER_PREFIX = "provider:";
export const AGENT_NOTE_ROOT_PATH = "(root)";
export const AGENT_NOTE_SEPARATOR = "; ";
export const AGENT_NOTE_UNSAFE_SEGMENT = "?";

// A path segment is a schema key or an index; anything else (a record key chosen by the model) is not copied.
export const AGENT_NOTE_SEGMENT_PATTERN = /^[\w-]{1,40}$/;

// The trace names a tool of the whitelist; the name the model asked for is never copied into it.
export const AGENT_TRACE_UNKNOWN_TOOL = "(unknown)";

// What goes back to the model (never to the client or the logs).
export const AGENT_FEEDBACK_MAX_ISSUES = 10;
export const AGENT_FEEDBACK_MAX_LENGTH = 1000;
export const AGENT_FEEDBACK_REPAIR_PREFIX = "Your previous answer was rejected. Answer again in the required format. Problems: ";
export const AGENT_FEEDBACK_TRUNCATED = "Your previous answer was cut off by the output limit. Answer again, shorter.";
export const AGENT_FEEDBACK_EMPTY = "Your previous answer was empty. Answer again in the required format.";
export const AGENT_FEEDBACK_INVALID_JSON = "Your previous answer was not valid JSON. Answer again in the required format.";
export const AGENT_FEEDBACK_TOOL_REJECTED_PREFIX = "The tool call was rejected and nothing was run. Call it again with valid arguments. Problems: ";
export const AGENT_FEEDBACK_TOOL_ARGUMENTS_INVALID_JSON = "The tool call was rejected and nothing was run: the arguments are not valid JSON.";
export const AGENT_FEEDBACK_TOOL_UNKNOWN_PREFIX = "The tool call was rejected and nothing was run: no such tool. Available tools: ";
export const AGENT_FEEDBACK_TOOL_LIMIT = "The tool call was rejected and nothing was run: too many tool calls. Answer with what you already have.";
export const AGENT_FEEDBACK_TOOL_FAILED = "The tool failed.";
export const AGENT_FEEDBACK_TOOL_NAME_MAX_LENGTH = 64;

export const AGENT_LOG_STEP_MESSAGE = "AI step";
export const AGENT_LOG_RUN_MESSAGE = "AI run finished";
