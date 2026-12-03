// Loaded by each app's next.config.ts through Node's own TypeScript support: keep it import-free.

/** Workspace packages every Next.js app compiles from source. */
export const TRANSPILE_PACKAGES = [
  "@website/audit",
  "@website/auth",
  "@website/config",
  "@website/db",
  "@website/domain",
  "@website/email",
  "@website/observability",
  "@website/permissions",
  "@website/ui",
];

/** Response headers on every page of every app (docs/security.md). */
export function securityHeaders(frames: "DENY" | "SAMEORIGIN" = "DENY") {
  return [
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "X-Frame-Options", value: frames },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  ];
}
