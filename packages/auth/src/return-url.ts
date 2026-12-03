import { SESSION_COOKIE } from "./session";
import { readCookie } from "./session-routes";

const RELATIVE_BASE = "https://relative.invalid";
// eslint-disable-next-line no-control-regex -- matching control characters is the purpose
const UNSAFE_IN_PATH = /[\u0000-\u001F\u007F\\]/;

export function safeReturnUrl(
  value: string | null | undefined,
  allowedOrigins: readonly string[],
): string | null {
  if (!value || value.length > 2048) return null;

  if (value.startsWith("/")) {
    if (UNSAFE_IN_PATH.test(value)) return null;
    return new URL(value, RELATIVE_BASE).origin === RELATIVE_BASE ? value : null;
  }

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.username || url.password) return null;
  const origins = new Set(
    allowedOrigins.flatMap((origin) => {
      try {
        return [new URL(origin).origin];
      } catch {
        return [];
      }
    }),
  );
  return origins.has(url.origin) ? url.href : null;
}

export function signInUrl(webUrl: string, returnTo: string): string {
  return `${webUrl.replace(/\/+$/, "")}/login?next=${encodeURIComponent(returnTo)}`;
}

/**
 * Where a signed-out visitor of a protected page goes: the web sign-in, coming back to `appUrl` +
 * the page. Null lets the request through; the page itself still verifies the session.
 */
export function protectedPageRedirect(
  request: Request,
  isProtected: (path: string) => boolean,
  webUrl: string,
  appUrl = "",
): string | null {
  const { pathname, search } = new URL(request.url);
  if (!isProtected(pathname) || readCookie(request, SESSION_COOKIE)) return null;
  return signInUrl(webUrl, `${appUrl}${pathname}${search}`);
}
