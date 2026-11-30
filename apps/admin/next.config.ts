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
    return [
      { source: "/:path*", headers: securityHeaders() },
      // The door scanner is the one page that may use the camera (N1.4); a later rule overrides the first.
      {
        source: "/events/:id/scan",
        headers: [
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
