import type { Instrumentation } from "next";

/** Next.js calls this once per server process. */
export async function register() {
  if (process.env["NEXT_RUNTIME"] !== "nodejs") return;
  try {
    (await import("./server/tracing")).startTracing();
  } catch (cause) {
    console.error(`tracing not started: ${String(cause)}`);
  }
}

/** An error thrown while rendering or in a server action reaches the Logs page (step 16.3). */
export const onRequestError: Instrumentation.onRequestError = async (error, _request, context) => {
  if (process.env["NEXT_RUNTIME"] !== "nodejs") return;
  try {
    const { adminStores } = await import("./server/stores");
    const failure = error as Error;
    adminStores().logger.error(failure.message || "request_error", {
      stack: failure.stack,
      route: context.routePath,
      kind: context.routeType,
    });
  } catch (cause) {
    console.error(`onRequestError failed: ${String(cause)}`);
  }
};
