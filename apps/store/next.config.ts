import path from "node:path";
import type { NextConfig } from "next";
import { securityHeaders, TRANSPILE_PACKAGES } from "@website/config/next";

const standalone: NextConfig =
  process.env["NEXT_OUTPUT"] === "standalone"
    ? { output: "standalone", outputFileTracingRoot: path.resolve(import.meta.dirname, "../..") }
    : {};

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  cacheComponents: true,
  experimental: { authInterrupts: true },
  transpilePackages: TRANSPILE_PACKAGES,
  serverExternalPackages: ["mysql2"],
  ...standalone,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders() }];
  },
};

export default nextConfig;
