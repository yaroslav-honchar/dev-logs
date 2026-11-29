// Request body limit (Q-11): 100 KB, enforced by oRPC.
export const BODY_LIMIT_MAX_BYTES = 100 * 1024;

// Rate limit (Q-12): 100 requests per minute per client address, on all routes.
export const RATE_LIMIT_WINDOW_MS = 60_000;
export const RATE_LIMIT_MAX_REQUESTS = 100;

export const SECURITY_CONTENT_TYPE_OPTIONS_HEADER = "X-Content-Type-Options";
export const SECURITY_CONTENT_TYPE_OPTIONS_VALUE = "nosniff";
export const SECURITY_FRAME_OPTIONS_HEADER = "X-Frame-Options";
// Helmet takes the lower-case word and sends it upper-case.
export const SECURITY_FRAME_OPTIONS_ACTION = "deny";
export const SECURITY_FRAME_ANCESTORS_DIRECTIVE = "frame-ancestors";
export const SECURITY_FRAME_ANCESTORS = ["'none'"];

// The only media type a request body may have.
export const REQUEST_ALLOWED_MEDIA_TYPE = "application/json";
