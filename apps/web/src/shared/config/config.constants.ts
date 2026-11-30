import { resolve } from "node:path";

export const CONFIG_REPO_ROOT = resolve(import.meta.dirname, "../../../../..");
export const CONFIG_ENV_FILE_NAME = ".env";

export const CONFIG_API_URL_VARIABLE = "API_URL";
export const CONFIG_API_URL_LOOPBACK_HOSTS = ["127.0.0.1", "[::1]", "localhost"];

export const CONFIG_REQUIRED_MESSAGE = "is required";
export const CONFIG_API_URL_MESSAGE = "must be an http URL with a non-default port (not 80), like http://<host>:<port>";
export const CONFIG_API_URL_LOOPBACK_MESSAGE
  = "must point to a loopback host (127.0.0.1, [::1] or localhost): the API rate limit counts users by the forwarded address only from loopback";
export const CONFIG_INVALID_MESSAGE = "Invalid configuration, the web app did not start:";
