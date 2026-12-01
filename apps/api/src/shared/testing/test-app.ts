import type { Container } from "inversify";
import type { Server } from "node:http";

import { mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { AppFactory } from "../../app";
import { CONFIG_SOURCE_TOKEN } from "../../config/config.tokens";
import { createContainer } from "../../container";
import { DbAdapter } from "../../db/db.adapter";

// The configured port is the one the server listens on: the `Host` check compares against it.
async function freePort(host: string): Promise<number> {
  const probe = createServer();

  await new Promise((resolve) => probe.listen(0, host, () => resolve(undefined)));
  const address = probe.address();
  await new Promise((resolve) => probe.close(resolve));

  if (address === null || typeof address === "string") throw new Error("No free port");

  return address.port;
}

// The composed app on a free port with a temporary SQLite file; `stop()` closes the server and removes the file.
export class TestApp {
  private constructor(
    readonly server: Server,
    readonly baseUrl: string,
    private readonly directory: string,
    readonly databasePath: string,
  ) {}

  static async start(host = "127.0.0.1", configure?: (container: Container) => void): Promise<TestApp> {
    const port = await freePort(host);

    const directory = mkdtempSync(join(tmpdir(), "devlog-test-app-"));
    const databasePath = join(directory, "test.db");
    const container = createContainer();

    container.rebind(CONFIG_SOURCE_TOKEN).toConstantValue({
      OPENAI_API_KEY: "test",
      API_HOST: host,
      API_PORT: String(port),
      DATABASE_PATH: databasePath,
    });

    configure?.(container);
    await container.get(DbAdapter).migrate();

    const server = container.get(AppFactory).create().listen(port, host);
    await new Promise((resolve) => server.once("listening", resolve));

    return new TestApp(server, `http://${host.includes(":") ? `[${host}]` : host}:${port}`, directory, databasePath);
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise((resolve) => this.server.close(resolve));
    rmSync(this.directory, { recursive: true, force: true });
  }
}
