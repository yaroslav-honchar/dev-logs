export const LOGGER_LEVEL = "info";
export const LOGGER_REDACTED_VALUE = "[redacted]";

export const LOGGER_REDACT_PATHS = [
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers['set-cookie']",
  "*.apiKey",
  "*.OPENAI_API_KEY",
  "*.authorization",
  "*.token",
];
