import { beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import {
  createSqlGalleryStore,
  createSqlLogStore,
  deleteExpired,
  LOG_RETENTION_DAYS,
} from "@website/db/sql";
import type { Message, Messenger } from "@website/domain/messaging";
import type { LogSinkEntry } from "@website/observability";
import { createAlbumPurge } from "../../apps/admin/src/server/gallery";
import { createLogRecorder } from "../../apps/admin/src/server/logs";
import { fakeDb } from "../support/fake-db";

type Db = Parameters<typeof createSqlLogStore>[0];
const DAY = 86_400_000;
const now = new Date("2026-12-03T00:00:00Z");
const later = (days: number) => new Date(now.getTime() + days * DAY);
const entry = (extra: Partial<LogSinkEntry> = {}): LogSinkEntry => ({
  signature: "a".repeat(64),
  level: "error",
  message: "save failed",
  context: '{"uid":"u1"}',
  ...extra,
});

let fake: ReturnType<typeof fakeDb>;
const store = () => createSqlLogStore(fake.db as unknown as Db);
beforeEach(() => {
  fake = fakeDb();
});

describe("logEntries store", () => {
  it("keeps one row per signature: count, first and last seen, last context", async () => {
    expect(await store().record(entry(), now)).toBe(true);
    expect(await store().record(entry({ context: '{"uid":"u2"}' }), later(1))).toBe(false);
    const [row, ...rest] = await store().list({});
    expect(rest).toEqual([]);
    expect(row).toMatchObject({
      id: "a".repeat(64),
      count: 2,
      firstSeenAt: now,
      lastSeenAt: later(1),
      context: '{"uid":"u2"}',
    });
  });

  it("lists newest first and filters by level", async () => {
    await store().record(entry({ signature: "b".repeat(64), level: "warn", message: "w" }), now);
    await store().record(entry(), later(1));
    expect((await store().list({})).map((r) => r.level)).toEqual(["error", "warn"]);
    expect((await store().list({ level: "warn" })).map((r) => r.message)).toEqual(["w"]);
  });

  it("`expire` deletes rows not seen for 30 days, a repeat keeps one alive", async () => {
    await store().record(entry({ signature: "b".repeat(64) }), now);
    await store().record(entry(), now);
    await store().record(entry(), later(LOG_RETENTION_DAYS - 1));
    const deleted = await deleteExpired(fake.db as unknown as Db, later(LOG_RETENTION_DAYS + 1));
    expect(deleted.logEntries).toBe(1);
    expect((await store().list({})).map((r) => r.id)).toEqual(["a".repeat(64)]);
  });
});

describe("log recorder", () => {
  const setup = (
    overrides: { send?: Mock<(message: Message, key: string) => Promise<unknown>> } = {},
  ) => {
    const send =
      overrides.send ??
      vi.fn<(message: Message, key: string) => Promise<unknown>>(() => Promise.resolve("sent"));
    const record = createLogRecorder({
      store: store(),
      superadmins: () => Promise.resolve(["root1", "root2"]),
      contacts: {
        contacts: () =>
          Promise.resolve(
            new Map([
              ["root1", { email: "a@example.org", phone: null }],
              ["root2", { email: null, phone: "+6281" }],
            ]),
          ),
      },
      send: (message, key) => send(message, key) as ReturnType<Messenger["send"]>,
      adminUrl: "https://admin.example.org",
      now: () => now,
    });
    return { record, send };
  };

  it("tells the superadmins ONCE about a new signature, never about repeats", async () => {
    const { record, send } = setup();
    await record(entry());
    await record(entry({ context: "{}" }));
    expect(send).toHaveBeenCalledTimes(2);
    expect(send.mock.calls.map((call) => call[1])).toEqual([
      `log:${"a".repeat(64)}:root1`,
      `log:${"a".repeat(64)}:root2`,
    ]);
    expect(send.mock.calls[0]?.[0]).toMatchObject({ channel: "email", to: "a@example.org" });
    expect((send.mock.calls[0]?.[0] as { text: string }).text).toContain(
      "https://admin.example.org/logs",
    );
    expect((send.mock.calls[0]?.[0] as { text: string }).text).toContain("save failed");
  });

  it("records the row even when the message cannot be sent", async () => {
    const { record } = setup({ send: vi.fn(() => Promise.reject(new Error("down"))) });
    await expect(record(entry())).rejects.toThrow("down");
    expect(await store().list({})).toHaveLength(1);
  });
});

describe("album images of deleted albums (gap of step 2.6)", () => {
  const image = (n: number) => ({
    url: `u${n}`,
    thumbUrl: `t${n}`,
    path: `galleries/${n}.webp`,
    thumbPath: `galleries/${n}_thumb.webp`,
    width: 1,
    height: 1,
  });
  const album = (deletedAt: Date | null, images: number[]) => ({
    slug: `a${images.join("")}`,
    eventId: "e1",
    eventTitle: "E",
    eventType: null,
    eventStartsAt: now,
    eventTimezone: null,
    eventLocation: null,
    eventDescription: null,
    images: images.map(image),
    totalPhotos: null,
    albumUrl: "",
    published: false,
    version: 1,
    createdAt: now,
    updatedAt: now,
    deletedAt,
  });

  it("removes the files of albums deleted more than 14 days ago, once", async () => {
    const albums = createSqlGalleryStore(fake.db as unknown as Db);
    for (const [id, data] of Object.entries({
      old: album(new Date(now.getTime() - 15 * DAY), [1, 2]),
      recent: album(new Date(now.getTime() - 13 * DAY), [3]),
      live: album(null, [4]),
    })) {
      await fake.db.collection("galleries").doc(id).set(data);
    }
    const remove = vi.fn((_path: string) => Promise.resolve());
    const purge = createAlbumPurge({ albums, storage: { remove }, now: () => now });
    expect(await purge()).toBe(1);
    expect(remove.mock.calls.map((call) => call[0]).sort()).toEqual([
      "galleries/1.webp",
      "galleries/1_thumb.webp",
      "galleries/2.webp",
      "galleries/2_thumb.webp",
    ]);
    expect((fake.docs.get("galleries/old")?.["images"] as unknown[]).length).toBe(0);
    expect((fake.docs.get("galleries/recent")?.["images"] as unknown[]).length).toBe(1);
    expect(await purge()).toBe(0);
  });
});
