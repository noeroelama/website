/** Next.js calls this once per server process. */
export async function register() {
  if (process.env["NEXT_RUNTIME"] !== "nodejs") return;
  try {
    (await import("./server/tracing")).startTracing();
  } catch (cause) {
    console.error(`tracing not started: ${String(cause)}`);
  }
}
