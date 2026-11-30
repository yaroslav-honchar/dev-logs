import { HOST_ALLOWED_ADDRESS, HOST_DEFAULT_PORT } from "./host.constants";

// The server answers only requests addressed to its own loopback address and port. A page on another domain that
// resolves to 127.0.0.1 (DNS rebinding) sends its own name as Host and never reaches routes, pages or Server Actions.
export class HostGuard {
  // `port` is the port the server listens on: the PORT variable of the shell, 3000 when it is not set.
  static isOwnHost(host: string | null, port: string | undefined): boolean {
    return host === `${HOST_ALLOWED_ADDRESS}:${port === undefined || port === "" ? HOST_DEFAULT_PORT : port}`;
  }
}
