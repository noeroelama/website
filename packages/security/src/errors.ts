export type PublicErrorCode =
  "invalid_input" | "unauthenticated" | "forbidden" | "conflict" | "rate_limited" | "internal";

const STATUS: Record<PublicErrorCode, number> = {
  invalid_input: 400,
  unauthenticated: 401,
  forbidden: 403,
  conflict: 409,
  rate_limited: 429,
  internal: 500,
};

const MESSAGE: Record<PublicErrorCode, string> = {
  invalid_input: "The request is invalid.",
  unauthenticated: "Sign-in required.",
  forbidden: "Request not allowed.",
  conflict: "This item was changed by someone else. Reload and try again.",
  rate_limited: "Too many requests. Try again later.",
  internal: "Something went wrong.",
};

const BY_NAME: Record<string, PublicErrorCode> = {
  ZodError: "invalid_input",
  UnauthenticatedError: "unauthenticated",
  ForbiddenError: "forbidden",
  ConcurrencyConflictError: "conflict",
};

export function toPublicError(error: unknown): { status: number; code: PublicErrorCode } {
  const code = (error instanceof Error && BY_NAME[error.name]) || "internal";
  return { status: STATUS[code], code };
}

export function jsonError(code: PublicErrorCode, headers: Record<string, string> = {}): Response {
  return Response.json(
    { error: code, message: MESSAGE[code] },
    { status: STATUS[code], headers: { "Cache-Control": "no-store", ...headers } },
  );
}

// shortcut: brand colours copied from packages/ui/src/styles.css because these pages are sent
// before any app stylesheet can load; update both if the palette changes.
const PAGE_STYLE = `:root{color-scheme:light dark;--bg:#fcf4f3;--text:#1f0006;--muted:#1f0006b3;--accent:#a8173a;--tint:#a8173a1f;--button:#3a000c;--on-button:#fcf4f3}
@media (prefers-color-scheme:dark){:root{--bg:#1f0006;--text:#fcf4f3;--muted:#fcf4f3bd;--accent:#d88a99;--tint:#d88a9926;--button:#fcf4f3;--on-button:#1f0006}}
body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 50% 30%,#e6b15a33,transparent 55%),var(--bg);color:var(--text);font-family:system-ui,sans-serif;line-height:1.5}
main{max-width:32rem;padding:3rem 1rem;text-align:center}svg{width:9rem;color:var(--accent)}.fill{fill:var(--tint)}
.eyebrow{margin:0 0 .5rem;color:var(--accent);font-size:.75rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase}
h1{margin:0 0 .75rem;font-size:1.875rem;line-height:1.2}h2{margin:2rem 0 .5rem;font-size:1.25rem}p{margin:0 0 1rem;color:var(--muted)}
a{display:inline-flex;align-items:center;min-height:2.75rem;padding:0 1.25rem;border-radius:9999px;background:var(--button);color:var(--on-button);font-weight:500;text-decoration:none}
a:focus-visible{outline:2px solid var(--accent);outline-offset:2px}`;

/** A self-contained page (no app stylesheet, no script) for answers sent before the app renders. */
export function staticPage(page: {
  lang: string;
  title: string;
  art: string;
  body: string;
}): string {
  return `<!doctype html>
<html lang="${page.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>${page.title}</title><style>${PAGE_STYLE}</style></head>
<body><main><svg viewBox="0 0 160 120" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${page.art}</svg>
${page.body}</main></body></html>`;
}

const STOPWATCH = `<circle class="fill" cx="80" cy="66" r="40"/><path d="M70 18h20M80 18v8M112 34l6-6M80 66l16-16"/>`;

/** The 429 page a browser sees when a page request is rate limited. */
export function rateLimitedPage(
  retryAfterSeconds: number,
  headers: Record<string, string>,
): Response {
  const html = staticPage({
    lang: "en",
    title: "Too many requests",
    art: STOPWATCH,
    body: `<p class="eyebrow">Error 429</p><h1>Too many requests</h1>
<p>You opened a lot of pages in a short time. Please wait ${retryAfterSeconds} seconds, then try again.</p>
<a href="">Try again</a>`,
  });
  return new Response(html, {
    status: STATUS.rate_limited,
    headers: {
      "Cache-Control": "no-store",
      ...headers,
      "Content-Type": "text/html; charset=utf-8",
    },
  });
}
