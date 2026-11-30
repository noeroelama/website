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
  async redirects() {
    return [
      { source: "/articles", destination: "/news", permanent: true },
      // Old account pages moved to the settings tabs; links in sent e-mails still use them.
      { source: "/account", destination: "/settings/account", permanent: true },
      {
        source: "/account/:tab(profile|signature)",
        destination: "/settings/:tab",
        permanent: true,
      },
      { source: "/settings", destination: "/settings/profile", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders("SAMEORIGIN") }];
  },
};

export default nextConfig;
