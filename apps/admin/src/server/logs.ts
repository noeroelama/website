import "server-only";
import type { LogRecord, SqlContactReader, SqlLogStore } from "@website/db/sql";
import { messageTo, type Messenger } from "@website/domain/messaging";
import { html } from "./notices";

export interface LogRecorderDeps {
  readonly store: Pick<SqlLogStore, "record">;
  readonly superadmins: () => Promise<string[]>;
  readonly contacts: Pick<SqlContactReader, "contacts">;
  readonly send: Messenger["send"];
  readonly adminUrl: string;
  readonly now: () => Date;
}

/** Logger sink: counts the sighting and tells the superadmins once per NEW signature. */
export function createLogRecorder(deps: LogRecorderDeps) {
  return async (entry: LogRecord): Promise<void> => {
    if (!(await deps.store.record(entry, deps.now()))) return;
    const uids = await deps.superadmins();
    const contacts = await deps.contacts.contacts(uids);
    const text = `New ${entry.level} on the platform: ${entry.message}\n\n${deps.adminUrl}/logs`;
    for (const uid of uids) {
      await deps.send(
        messageTo(contacts.get(uid) ?? null, {
          subject: `Log: ${entry.message}`,
          text,
          html: html(text),
        }),
        `log:${entry.signature}:${uid}`,
      );
    }
  };
}
