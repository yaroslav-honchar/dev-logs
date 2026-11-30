import { z } from "zod";

import { CONFIG_API_HOST_MESSAGE, CONFIG_EMPTY_MESSAGE, CONFIG_API_PORT_MAX, CONFIG_API_PORT_MIN, CONFIG_API_PORT_MESSAGE, CONFIG_REQUIRED_MESSAGE } from "./config.constants";
import { ConfigHost } from "./config.host";

const configTextSchema = z.string({ error: CONFIG_REQUIRED_MESSAGE }).min(1, CONFIG_EMPTY_MESSAGE);

const configPortSchema = z
  .string({ error: CONFIG_REQUIRED_MESSAGE })
  .min(1, { error: CONFIG_EMPTY_MESSAGE, abort: true })
  .regex(/^\d+$/, CONFIG_API_PORT_MESSAGE)
  .transform(Number)
  .pipe(
    z
      .number()
      .min(CONFIG_API_PORT_MIN, CONFIG_API_PORT_MESSAGE)
      .max(CONFIG_API_PORT_MAX, CONFIG_API_PORT_MESSAGE),
  );

export const configSchema = z.object({
  OPENAI_API_KEY: configTextSchema,
  API_HOST: configTextSchema.refine(
    (host) => !ConfigHost.isUnspecified(host),
    CONFIG_API_HOST_MESSAGE,
  ),
  API_PORT: configPortSchema,
  DATABASE_PATH: configTextSchema,
});
