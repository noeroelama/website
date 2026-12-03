import type { AuditEvent, Snapshot } from "@website/audit";
import type { Welcome } from "@website/domain/content";
import { createSqlAuditWriter } from "./audit";
import type { Database } from "./store";

const snapshot = (w: Welcome | null): Snapshot => ({
  name: w?.name ?? null,
  text: w?.text ?? null,
  photo: w?.photo ? { ...w.photo } : null,
});

/** The editable home page content: one `settings/publicPage` document, no store of its own. */
export function createSqlPublicPageStore(db: Database) {
  const ref = db.collection("settings").doc("publicPage");
  return {
    async welcome(): Promise<Welcome | null> {
      return ((await ref.get()).get("welcome") as Welcome | undefined) ?? null;
    },
    /** Replace the welcome, with one audit entry in the same transaction. */
    async setWelcome(
      welcome: Welcome,
      auditFor: (before: Snapshot, after: Snapshot) => AuditEvent,
    ): Promise<void> {
      const audit = createSqlAuditWriter(db);
      await db.runTransaction(async (tx) => {
        const current = await tx.get(ref);
        const log = await audit.begin(tx);
        tx.set(ref, { ...current.data(), welcome });
        log.append(
          auditFor(
            snapshot((current.get("welcome") as Welcome | undefined) ?? null),
            snapshot(welcome),
          ),
        );
      });
    },
  };
}
export type SqlPublicPageStore = ReturnType<typeof createSqlPublicPageStore>;
