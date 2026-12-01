import { CONFIG_API_HOST_UNSPECIFIED } from "./config.constants";

export class ConfigHost {
  // Decided by the parsed address, not by the text: `0`, `::0` and `0:0:0:0:0:0:0:0` all bind every interface.
  static isUnspecified(host: string): boolean {
    const text = host.trim();

    try {
      return CONFIG_API_HOST_UNSPECIFIED.includes(new URL(`http://${text.includes(":") && !text.startsWith("[") ? `[${text}]` : text}`).hostname);
    } catch {
      return false;
    }
  }
}
