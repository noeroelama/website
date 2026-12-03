import { baseEnv } from "@website/config/env";
import { setQueryTrace } from "@website/db/sql";
import { createLogger } from "@website/observability";
import { registerSlowRequestTracing, traceCall } from "@website/observability/tracing";

/** Slow requests go to stderr.log as one `slow_request` line (DEC-32); never fails the start-up. */
export function startTracing(): void {
  const logger = createLogger({
    service: "store",
    level: baseEnv.shape.LOG_LEVEL.catch("info").parse(process.env["LOG_LEVEL"]),
  });
  registerSlowRequestTracing({
    thresholdMs: baseEnv.shape.SLOW_REQUEST_MS.catch(1000).parse(process.env["SLOW_REQUEST_MS"]),
    log: (message, fields) => logger.warn(message, fields),
  });
  setQueryTrace(traceCall);
}
