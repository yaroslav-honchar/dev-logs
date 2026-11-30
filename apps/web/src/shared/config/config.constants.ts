export const CONFIG_API_URL_VARIABLE = "API_URL";
export const CONFIG_API_URL_LOOPBACK_HOSTS = ["127.0.0.1", "[::1]", "localhost"];

export const CONFIG_REQUIRED_MESSAGE = "is required";
export const CONFIG_API_URL_MESSAGE = "must be a URL like http://<host>:<port>";
export const CONFIG_API_URL_SCHEME_MESSAGE = "must use http (https and other schemes are not supported)";
export const CONFIG_API_URL_PORT_MESSAGE = "must name a port other than the default one (80), like http://<host>:<port>";
export const CONFIG_API_URL_PATH_MESSAGE = "must be only an address and a port, with no path";
export const CONFIG_API_URL_LOOPBACK_MESSAGE
  = "must point to a loopback host (127.0.0.1, [::1] or localhost): the API rate limit counts users by the forwarded address only from loopback";
export const CONFIG_INVALID_MESSAGE = "Invalid configuration, the web app did not start:";
