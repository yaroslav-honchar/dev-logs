// Request body limit (Q-11): 100 KB, enforced by oRPC.
export const BODY_LIMIT_MAX_BYTES = 100 * 1024;

// Rate limit (Q-12): 100 requests per minute per client address, on all routes.
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 100;

// AI rate limit: every AI request costs money, so the routes under this prefix get a second, stricter limit of
// 10 requests per minute per client address, on top of the general one (decision of 2026-11-30).
export const AI_ROUTE_PREFIX = "/ai";
export const AI_RATE_LIMIT_MAX_REQUESTS = 10;

// `X-Forwarded-For` is believed only when the connection comes from the loopback address (the web server on this
// machine): then the right-most non-loopback address of the header is counted; from any other address the header is
// ignored and the connection's own address is counted.
export const FORWARDED_ADDRESS_TRUST = "loopback";

export const SECURITY_CONTENT_TYPE_OPTIONS_HEADER = "X-Content-Type-Options";
export const SECURITY_CONTENT_TYPE_OPTIONS_VALUE = "nosniff";
export const SECURITY_FRAME_OPTIONS_HEADER = "X-Frame-Options";
// Helmet takes the lower-case word and sends it upper-case.
export const SECURITY_FRAME_OPTIONS_ACTION = "deny";
export const SECURITY_FRAME_ANCESTORS_DIRECTIVE = "frame-ancestors";
export const SECURITY_FRAME_ANCESTORS = ["'none'"];

// The only media type a request body may have.
export const REQUEST_ALLOWED_MEDIA_TYPE = "application/json";

// Origin check: the API speaks plain HTTP on its own address; a browser marks a request from another site with this
// `Sec-Fetch-Site` value (`same-origin`, `same-site` and `none` are served).
export const REQUEST_ORIGIN_SCHEME = "http";
export const REQUEST_CROSS_SITE_VALUE = "cross-site";
