# @website/ui

Shared presentational React components.

## Responsibilities

- Layout and small UI building blocks used by web, admin and store

## Structure

| Export                  | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `AppShell`              | Page layout with title                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `StatusBadge`           | Small status label                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `ErrorPage`             | Shared 403/404/410/500/offline page ([docs](docs/error-pages.md))                                                                                                                                                                                                                                                                                                                                                                                 |
| `RouteProgress`         | Top loading bar while a link loads its page (`NavigationProgress` fed by the Next.js router); mount once in each app's root layout inside `<Suspense>`                                                                                                                                                                                                                                                                                            |
| `CountryMap`            | Draggable, zoomable map of the Asia–Oceania countries (pinch, wheel, + − ⟲); a click or Enter chooses a country, `fitTo(code)` zooms it to 70%. Zoom buttons, reset and `fitTo` glide (off with reduced motion); hover outlines the country; an invisible 16 px hit area around each country (small ones on top) makes islands easy to click. Used by web `/map` and the admin chapter form; shapes in `map-countries.ts`, maths in `map-view.ts` |
| `sendWithProgress`      | POST a file and report how much is sent (XMLHttpRequest: `fetch` cannot report upload progress); optional cancel through an `AbortSignal`                                                                                                                                                                                                                                                                                                         |
| `UploadBar`             | "Uploading… n%" + bar (+ X when the upload can be cancelled) under an upload control; labels from the app                                                                                                                                                                                                                                                                                                                                         |
| `initials`, `shortName` | Avatar initials ("NK") and a name cut to 13 characters + "..." when over 16                                                                                                                                                                                                                                                                                                                                                                       |
| `./styles.css`          | Design tokens and base styles ([docs](docs/design-tokens.md))                                                                                                                                                                                                                                                                                                                                                                                     |

## Rules

- Components never fetch data, read env or make authorization decisions (`sendWithProgress` only sends what the caller gives it).
- Only Next.js apps use this package (`next` is a peer dependency, for `RouteProgress`).
- Colours, type, spacing, radius and shadows come from `styles.css` tokens — no hardcoded values.

## Commands

```bash
pnpm --filter @website/ui lint
pnpm --filter @website/ui typecheck
```

## Documentation

Feature docs for this workspace: [`docs/`](docs/README.md).
Project-wide guides: [../../docs/](../../docs/README.md).
