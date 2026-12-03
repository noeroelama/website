import "server-only";
import { lazyEnv } from "@website/config/env";
import { createSqlVitalsStore, getDatabaseForRole, parseVitalBatch } from "@website/db/sql";
import { createBeaconRoute } from "@website/security";
import { getStoreEnv } from "./env";

const store = lazyEnv(() => {
  const env = getStoreEnv();
  return createSqlVitalsStore(
    getDatabaseForRole({
      role: "store_rw",
      url: env.DATABASE_URL,
      connectionLimit: env.DATABASE_CONNECTION_LIMIT,
    }),
  );
});

/** `navigator.sendBeacon` target of the Web Vitals reporter (step 17.2): one small batch per page view. */
export const recordVitals = createBeaconRoute({
  maxBytes: 1024,
  parse: parseVitalBatch,
  record: (batch) => store().recordBatch("store", batch, new Date()),
});
