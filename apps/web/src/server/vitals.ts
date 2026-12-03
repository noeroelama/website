import "server-only";
import { lazyEnv } from "@website/config/env";
import { createSqlVitalsStore, parseVitalBatch } from "@website/db/sql";
import { createBeaconRoute } from "@website/security";
import { webDb } from "./db";

const store = lazyEnv(() => createSqlVitalsStore(webDb()));

/** `navigator.sendBeacon` target of the Web Vitals reporter (step 17.2): one small batch per page view. */
export const recordVitals = createBeaconRoute({
  maxBytes: 1024,
  parse: parseVitalBatch,
  record: (batch) => store().recordBatch("web", batch, new Date()),
});
