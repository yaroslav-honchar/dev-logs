import type { z } from "zod";

import type { configSchema } from "./config.schema";

export type ConfigValues = z.output<typeof configSchema>;

export type ConfigSource = Readonly<Record<string, string | undefined>>;
