import { resolve } from "node:path";

export const CONFIG_REPO_ROOT = resolve(import.meta.dirname, "../../../..");

export const CONFIG_API_PORT_MIN = 1024;
export const CONFIG_API_PORT_MAX = 65535;

export const CONFIG_REQUIRED_MESSAGE = "is required";
export const CONFIG_EMPTY_MESSAGE = "must not be empty";
export const CONFIG_API_PORT_MESSAGE = `must be an integer from ${CONFIG_API_PORT_MIN} to ${CONFIG_API_PORT_MAX}`;

export const CONFIG_ENV_FILE_NAME = ".env";
export const CONFIG_INVALID_MESSAGE = "Invalid configuration, the API did not start:";
