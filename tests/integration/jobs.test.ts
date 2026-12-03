import { beforeEach, describe, expect, it } from "vitest";
import {
  createSqlJobStore,
  deleteExpired,
  JOB_BACKOFF_MS,
  JOB_MAX_ATTEMPTS,
} from "@website/db/sql";
import { createJobRunner } from "../../apps/admin/src/server/jobs";
import { fakeDb } from "../support/fake-db";

type Db = Parameters<typeof createSqlJobStore>[0];
const MIN = 60_000;
let clock = new Date("2026-12-03T00:00:00Z").getTime();
const now = () => new Date(clock);
const advance = (ms: number) => {
  clock += ms;
};

let fake: ReturnType<typeof fakeDb>;
let ran: string[];
let failing: Set<string>;
const store = () => createSqlJobStore(fake.db as unknown as Db);
const runner = (extra: { batch?: number; budgetMs?: number; slowMs?: number } = {}) =>
  createJobRunner({
    store: store(),
    handlers: {
      echo: (payload) => {
        advance(extra.slowMs ?? 0);
        if (failing.has(payload["id"] as string)) return Promise.reject(new Error("down"));
        ran.push(payload["id"] as string);
        return Promise.resolve();
      },
    },
    now,
    ...(extra.batch && { batch: extra.batch }),
    ...(extra.budgetMs && { budgetMs: extra.budgetMs }),
  });
const job = (id: string, kind = "echo") => ({ kind, key: id, payload: { id } });

beforeEach(() => {
  fake = fakeDb();
  clock = new Date("2026-12-03T00:00:00Z").getTime();
  ran = [];
  failing = new Set();
});

describe("job table (step 17.4)", () => {
  it("runs a queued job once and keeps it as done", async () => {
    expect(await store().enqueue(job("a"), now())).toBe(true);
    expect(await runner()()).toEqual({ claimed: 1, done: 1, retried: 0, failed: 0 });
    expect(await runner()()).toMatchObject({ claimed: 0 });
    expect(ran).toEqual(["a"]);
    expect((await store().statusOf("echo", ["a", "ghost"])).get("a")).toBe("done");
    expect((await store().statusOf("echo", ["a", "ghost"])).has("ghost")).toBe(false);
  });

  it("a second enqueue of the same kind and key changes nothing, even after it ran", async () => {
    expect(await store().enqueue(job("a"), now())).toBe(true);
    expect(await store().enqueue(job("a"), now())).toBe(false);
    await runner()();
    expect(await store().enqueue(job("a"), now())).toBe(false);
    await runner()();
    expect(ran).toEqual(["a"]);
    expect(await store().enqueue(job("a", "other"), now())).toBe(true);
  });

  it("enqueues in the caller's transaction: it is kept or dropped with the change", async () => {
    await fake.db
      .runTransaction(async (tx) => {
        await store().enqueueIn(tx as never, job("kept"), now());
        return Promise.resolve();
      })
      .catch(() => undefined);
    expect((await store().statusOf("echo", ["kept"])).get("kept")).toBe("queued");
    await expect(
      fake.db.runTransaction(async (tx) => {
        await store().enqueueIn(tx as never, job("dropped"), now());
        throw new Error("the change failed");
      }),
    ).rejects.toThrow("the change failed");
    // the fake applies writes only on success, like MySQL's commit
    expect((await store().statusOf("echo", ["dropped"])).has("dropped")).toBe(false);
  });

  it("retries with growing back-off, then shows the job as failed with its error", async () => {
    failing = new Set(["a"]);
    await store().enqueue(job("a"), now());
    for (let attempt = 1; attempt < JOB_MAX_ATTEMPTS; attempt++) {
      expect(await runner()()).toMatchObject({ retried: 1, failed: 0 });
      expect(await runner()()).toMatchObject({ claimed: 0 }); // waiting for runAfter
      advance(JOB_BACKOFF_MS[attempt - 1] as number);
    }
    expect(await runner()()).toMatchObject({ claimed: 1, retried: 0, failed: 1 });
    advance(24 * 60 * MIN);
    expect(await runner()()).toMatchObject({ claimed: 0 });
    const [saved] = [...fake.docs.values()];
    expect(saved).toMatchObject({
      status: "failed",
      attempts: JOB_MAX_ATTEMPTS,
      lastError: "Error: down",
    });
    expect((await store().statusOf("echo", ["a"])).get("a")).toBe("failed");
  });

  it("takes at most one batch per call, oldest first", async () => {
    for (const id of ["a", "b", "c", "d", "e"]) {
      await store().enqueue(job(id), now());
      advance(1000);
    }
    expect(await runner({ batch: 2 })()).toMatchObject({ claimed: 2, done: 2 });
    expect(ran).toEqual(["a", "b"]);
    expect(await runner({ batch: 10 })()).toMatchObject({ claimed: 3 });
    expect(ran).toEqual(["a", "b", "c", "d", "e"]);
  });

  it("stops starting jobs when its time budget is used up and puts the rest back without a try used", async () => {
    for (const id of ["a", "b", "c"]) await store().enqueue(job(id), now());
    const result = await runner({ batch: 3, budgetMs: 5000, slowMs: 3000 })();
    expect(result).toMatchObject({ claimed: 3, done: 2 });
    expect(ran).toHaveLength(2);
    expect(await runner()()).toMatchObject({ claimed: 1, done: 1 });
    expect(ran).toHaveLength(3);
    expect([...fake.docs.values()].every((j) => j["attempts"] === 1)).toBe(true);
  });

  it("takes a job back that a crashed call left running", async () => {
    await store().enqueue(job("a"), now());
    await store().claimDue(now(), 5);
    expect(await runner()()).toMatchObject({ claimed: 0 }); // still leased
    advance(11 * MIN);
    expect(await runner()()).toMatchObject({ claimed: 1, done: 1 });
  });

  it("fails a job whose kind has no handler instead of looping", async () => {
    await store().enqueue(job("a", "unknown"), now());
    expect(await runner()()).toMatchObject({ retried: 1 });
    expect([...fake.docs.values()][0]?.["lastError"]).toContain("No handler");
  });

  it("`expire` removes finished and failed jobs later, never a waiting one", async () => {
    await store().enqueue(job("done"), now());
    await runner()();
    await store().enqueue(job("waiting"), now());
    const deleted = await deleteExpired(
      fake.db as unknown as Db,
      new Date(clock + 40 * 86_400_000),
    );
    expect(deleted.jobs).toBe(1);
    expect([...fake.docs.values()].map((j) => j["key"])).toEqual(["waiting"]);
  });
});
