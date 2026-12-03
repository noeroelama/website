import { beforeEach, describe, expect, it } from "vitest";
import { createSqlPublicPageStore } from "@website/db/sql";
import { normalizePermissions, type Principal } from "@website/permissions";
import { createPublicPageActions } from "../../apps/admin/src/server/public-page";
import { fakeDb } from "../support/fake-db";

type Db = Parameters<typeof createSqlPublicPageStore>[0];
const staff = (permissions: string[]): Principal => ({
  kind: "user",
  userId: "editor-1",
  active: true,
  assignments: [
    {
      roleId: "r",
      scope: { type: "global" },
      permissions: new Set(normalizePermissions(permissions)),
    },
  ],
});
const context = () =>
  Promise.resolve({ actorEmail: "editor@example.org", requestId: "req-123456", authTime: null });
const as = (principal: Principal) => [() => Promise.resolve(principal), context] as const;
const photo = {
  url: "https://example.org/welcome.webp",
  thumbUrl: "https://example.org/welcome_thumb.webp",
  path: "home/welcome_1_abcd1234.webp",
  thumbPath: "home/welcome_1_abcd1234_thumb.webp",
  width: 800,
  height: 1000,
};
const welcome = { photo, name: "Budi Santoso", text: "Salam.\n\nSelamat datang." };

let fake: ReturnType<typeof fakeDb>;
const db = () => fake.db as unknown as Db;
const store = () => createSqlPublicPageStore(db());
const actions = () => createPublicPageActions({ publicPage: store() });

beforeEach(() => {
  fake = fakeDb();
});

describe("public page: welcome (sambutan)", () => {
  it("has no welcome until one is saved", async () => {
    expect(await store().welcome()).toBeNull();
  });

  it("needs public_page.edit", async () => {
    const result = await actions().saveWelcome(...as(staff(["public_page.read"])))(welcome);
    expect(result).toMatchObject({ error: "forbidden" });
    expect(await store().welcome()).toBeNull();
  });

  it("saves the photo, name and text and reads them back", async () => {
    const result = await actions().saveWelcome(...as(staff(["public_page.edit"])))(welcome);
    expect(result.ok).toBe(true);
    expect(await store().welcome()).toEqual(welcome);
  });

  it("refuses markup in the text and unknown fields", async () => {
    const editor = staff(["public_page.edit"]);
    expect(
      await actions().saveWelcome(...as(editor))({ ...welcome, text: "<script>x</script>" }),
    ).toMatchObject({ error: "invalid_input" });
    expect(await actions().saveWelcome(...as(editor))({ ...welcome, extra: 1 })).toMatchObject({
      error: "invalid_input",
    });
  });
});
