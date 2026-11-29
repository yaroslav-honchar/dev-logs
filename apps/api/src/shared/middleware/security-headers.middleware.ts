import type { RequestHandler } from "express";

import helmet from "helmet";
import { injectable } from "inversify";

import {
  SECURITY_FRAME_ANCESTORS,
  SECURITY_FRAME_ANCESTORS_DIRECTIVE,
  SECURITY_FRAME_OPTIONS_ACTION,
} from "./middleware.constants";

@injectable()
export class SecurityHeadersMiddleware {
  readonly handler: RequestHandler;

  constructor() {
    // Helmet's defaults (nosniff, no X-Powered-By, HSTS, ...) plus framing denied in both the old and the CSP form.
    this.handler = helmet({
      frameguard: { action: SECURITY_FRAME_OPTIONS_ACTION },
      contentSecurityPolicy: { directives: { [SECURITY_FRAME_ANCESTORS_DIRECTIVE]: SECURITY_FRAME_ANCESTORS } },
    });
  }
}
