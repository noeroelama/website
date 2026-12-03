import { baseEnv } from "@website/config/env";
import { setQueryTrace } from "@website/db/sql";
import { registerSlowRequestTracing, traceCall } from "@website/observability/tracing";
import { adminStores } from "./stores";

/** Slow requests go to stderr.log as one `slow_request` line (DEC-32); never fails the start-up. */
export function startTracing(): void {
  registerSlowRequestTracing({
    thresholdMs: baseEnv.shape.SLOW_REQUEST_MS.catch(1000).parse(process.env["SLOW_REQUEST_MS"]),
    // The admin logger also writes the Logs page (one row per route).
    log: (message, fields) => adminStores().logger.warn(message, fields),
  });
  setQueryTrace(traceCall);
}
