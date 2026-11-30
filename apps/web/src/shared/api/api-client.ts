import "server-only";
import { createApiClient } from "@packages/contract/client";

import { readConfig } from "../config";

export const getApiClient = () => {
  return createApiClient({ url: readConfig().get("apiUrl") });
};
