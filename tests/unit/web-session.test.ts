import { beforeEach, describe, expect, it, vi } from "vitest";
import type * as Auth from "@website/auth";

const calls = vi.hoisted((): string[] => []);
const cookie = vi.hoisted((): { value: string | undefined } => ({ value: undefined }));

vi.mock("../../apps/web/node_modules/next/headers.js", () => ({
  cookies: () =>
    Promise.resolve({ get: () => (cookie.value ? { value: cookie.value } : undefined) }),
}));
vi.mock("../../apps/web/node_modules/next/server.js", () => ({
  connection: () => {
    calls.push("connection");
    return Promise.resolve();
  },
}));
vi.mock("@website/auth", async (importOriginal) => ({
  ...(await importOriginal<typeof Auth>()),
  createIdentityProvider: () => ({
    verifySessionCookie: () => {
      calls.push("verify");
      return Promise.resolve(null);
    },
  }),
}));
vi.mock("@website/config/env", () => ({ lazyEnv: <T>(make: () => T) => make }));
vi.mock("@website/db/sql", () => ({ createSqlAuthAccountStore: () => ({}) }));
vi.mock("../../apps/web/src/server/db", () => ({ webDb: () => ({}) }));
vi.mock("../../apps/web/src/server/env", () => ({
  getWebEnv: () => ({ SESSION_SECRET: "s" }),
}));
vi.mock("../../apps/web/src/server/messaging", () => ({}));
vi.mock("../../apps/web/src/server/passkeys", () => ({}));

import { getSignedInUser } from "../../apps/web/src/server/session";

describe("getSignedInUser", () => {
  beforeEach(() => {
    calls.length = 0;
    cookie.value = undefined;
  });

  // The session check reads the clock; with Cache Components that is only allowed at request time.
  it("waits for the request before it checks a session cookie", async () => {
    cookie.value = "signed";
    await getSignedInUser();
    expect(calls).toEqual(["connection", "verify"]);
  });

  it("returns null without a cookie", async () => {
    expect(await getSignedInUser()).toBeNull();
    expect(calls).toEqual([]);
  });
});
