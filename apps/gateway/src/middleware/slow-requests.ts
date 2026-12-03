import { createMiddleware } from "hono/factory";
import { traceRequest } from "@website/observability/tracing";
import type { GatewayVariables } from "../types";

/** Root span of a request; the route is the Hono pattern ("/v1/events/:id"), never the URL. */
export const slowRequests = createMiddleware<{ Variables: GatewayVariables }>((c, next) =>
  traceRequest(
    () => c.req.matchedRoutes.findLast((route) => route.path !== "/*")?.path ?? "unknown",
    next,
  ),
);
