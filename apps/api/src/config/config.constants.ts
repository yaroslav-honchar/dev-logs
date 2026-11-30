import { resolve } from "node:path";

export const CONFIG_REPO_ROOT = resolve(import.meta.dirname, "../../../..");

export const CONFIG_API_PORT_MIN = 1024;
export const CONFIG_API_PORT_MAX = 65535;

export const CONFIG_REQUIRED_MESSAGE = "is required";
export const CONFIG_EMPTY_MESSAGE = "must not be empty";
export const CONFIG_API_PORT_MESSAGE = `must be an integer from ${CONFIG_API_PORT_MIN} to ${CONFIG_API_PORT_MAX}`;

// Spellings of "every interface" after URL normalisation (`0`, `::0`, `0:0:0:0:0:0:0:0`, `000.000.000.000` ...).
export const CONFIG_API_HOST_UNSPECIFIED = ["0.0.0.0", "[::]", "[::ffff:0:0]"];
export const CONFIG_API_HOST_MESSAGE = "must be a concrete address, not an unspecified one (0.0.0.0, ::): requests are accepted only for the configured address";

export const CONFIG_ENV_FILE_NAME = ".env";
export const CONFIG_INVALID_MESSAGE = "Invalid configuration, the API did not start:";
