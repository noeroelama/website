import "server-only";
import type { SqlJobStore } from "@website/db/sql";

export type JobHandler = (payload: Record<string, unknown>) => Promise<void>;

/** Cron `jobs` (DEC-33): one bounded batch per call, one job at a time, nothing runs after the time budget. */
export function createJobRunner(deps: {
  readonly store: Pick<SqlJobStore, "claimDue" | "release" | "finish" | "fail">;
  readonly handlers: Readonly<Record<string, JobHandler>>;
  readonly now: () => Date;
  readonly batch?: number;
  readonly budgetMs?: number;
}) {
  const batch = deps.batch ?? 10;
  const budgetMs = deps.budgetMs ?? 20_000;
  return async () => {
    const started = deps.now().getTime();
    const claimed = await deps.store.claimDue(deps.now(), batch);
    const result = { claimed: claimed.length, done: 0, retried: 0, failed: 0 };
    for (const job of claimed) {
      if (deps.now().getTime() - started > budgetMs) {
        await deps.store.release(job.id, deps.now());
        continue;
      }
      try {
        const handler = Object.hasOwn(deps.handlers, job.kind)
          ? deps.handlers[job.kind]
          : undefined;
        if (!handler) throw new Error(`No handler for job kind "${job.kind}"`);
        await handler(job.payload);
        await deps.store.finish(job.id, deps.now());
        result.done += 1;
      } catch (error) {
        const outcome = await deps.store.fail(job.id, String(error), deps.now());
        result[outcome === "failed" ? "failed" : "retried"] += 1;
      }
    }
    return result;
  };
}
