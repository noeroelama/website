import { protectedPageRedirect } from "@website/auth";
import {
  baseEnv,
  databaseEnv,
  lazyEnv,
  loadEnv,
  publicUrlsEnv,
  rateLimitEnv,
} from "@website/config/env";
import { createSqlRateLimitStore, getDatabaseForRole } from "@website/db/sql";
import { createLogger } from "@website/observability";
import { createRequestGuard, type GuardResult } from "@website/security";

const getEnv = lazyEnv(() =>
  loadEnv(
    baseEnv
      .extend(rateLimitEnv.shape)
      .extend(publicUrlsEnv.pick({ WEB_URL: true, STORE_URL: true }).shape),
    {
      APP_ENV: process.env["NODE_ENV"] === "development" ? "development" : undefined,
      ...process.env,
    },
  ),
);

const getGuard = lazyEnv(() => {
  const env = getEnv();
  const logger = createLogger({ service: "store", level: env.LOG_LEVEL });
  return createRequestGuard({
    appEnv: env.APP_ENV,
    secret: env.RATE_LIMIT_SECRET,
    mode: "same-site",
    privatePrefixes: ["/api/", "/account", "/cart", "/checkout"],
    sharedStore: () => {
      const db = loadEnv(baseEnv.extend(databaseEnv.shape), process.env);
      return createSqlRateLimitStore(
        getDatabaseForRole({
          role: "store_rw",
          url: db.DATABASE_URL,
          connectionLimit: db.DATABASE_CONNECTION_LIMIT,
        }),
      );
    },
    onStoreError: (error) => logger.error("rate_limit_store_error", { error: String(error) }),
  });
});

export function guardRequest(request: Request): Promise<GuardResult> {
  return getGuard()(request);
}

/** The cart stays open to guests (like most shops); the account and checkout need a session. */
const isPrivatePage = (path: string) =>
  ["/account", "/checkout"].some((page) => path === page || path.startsWith(`${page}/`));

export function signInRedirect(request: Request): string | null {
  const { WEB_URL, STORE_URL } = getEnv();
  return WEB_URL && STORE_URL
    ? protectedPageRedirect(request, isPrivatePage, WEB_URL, STORE_URL)
    : null;
}
