# Error pages

## What it does

web, admin and store show one shared page for every common error: 403 (access denied), 404 (page
not found), 410 (link expired), 500 (something went wrong) and "offline". Each state has a
line-art drawing, a large faint status number that tilts with the pointer, "Go back" (only when
there is a previous page) and "Back to home". The page follows the device's light/dark setting.

The page never shows the error message or stack trace. Next.js prints the full error in the
**server terminal** together with a short `digest`; the 500 page shows only that digest as
"Reference" with a Copy button, so a report from a user can be matched to the server log line.

There is no 401 page: signed-out visitors are redirected to sign-in (admin in `proxy.ts`, web pages
with `redirect("/login?next=…")`).

## Where it lives

- Copy and titles: `packages/ui/src/error-copy.ts` (`ERROR_COPY`, plain data so server pages can
  use it in `metadata`)
- Component: `packages/ui/src/error-page.tsx` (`ErrorPage`, `RouteError`), styles `.ui-error*` in
  `packages/ui/src/styles.css`
- Next.js files in each app (`apps/{web,admin,store}/src/app/`):

  | File               | When it is shown                                       | Status        |
  | ------------------ | ------------------------------------------------------ | ------------- |
  | `not-found.tsx`    | Unknown URL, or a page calls `notFound()`              | 404           |
  | `forbidden.tsx`    | A page calls `forbidden()` (from `next/navigation`)    | 403           |
  | `error.tsx`        | A page throws (`RouteError`, has a "Try again" button) | 500 / offline |
  | `global-error.tsx` | The root layout throws (loads its own styles and font) | 500 / offline |

- Pages sent before the app renders (`staticPage` in `packages/security/src/errors.ts`, no app
  stylesheet, same look): 429 from the request guard and the bilingual 503 maintenance page
  (`apps/web/src/lib/maintenance.ts`).
- Tests: `tests/security/error-pages.test.ts`, `tests/security/request-guard.test.ts`,
  `tests/e2e/security.spec.ts`

## How to use it

Throw or call the Next.js function on the server; the matching page is shown automatically:

```tsx
import { forbidden, notFound } from "next/navigation";

if (!item) notFound();
if (!allowed) forbidden(); // the permission check itself still happens on the server
```

For an expired link, render `<ErrorPage status={410} />` from the page that checks the token.

## Rules and assumptions

- Never pass `error.message`, `error.stack` or other error details to the page, and never
  `console.*` them in the browser. The security test fails if an error page does.
- "Offline": `RouteError` shows it while `navigator.onLine` is false and calls `retry()` as soon
  as the browser reports it is back online. A full reload while offline shows the browser's own page.
- Tilt runs only with a mouse and stops under `prefers-reduced-motion` (so does the float); the drawings and the big
  number are `aria-hidden`, the copy result is announced (`aria-live`).
- The 429 page is HTML only for browser page requests (`Accept: text/html`, not `/api/`, not the
  gateway); everything else keeps the JSON answer.
- Next.js already logs server errors (with the digest) in the server terminal; no extra logging
  is needed. In development (`next dev`) Next.js also shows its error overlay with details —
  production builds never do.
- Pages rendered with Partial Prerendering stream, so a `forbidden()`/`notFound()` called inside
  `<Suspense>` shows the page but keeps HTTP status 200.
- The gateway has no pages: it returns RFC 9457 problem JSON (`apps/gateway/src/http/problem.ts`).

## Configuration

`experimental.authInterrupts: true` in each app's `next.config.ts` enables `forbidden()`.
