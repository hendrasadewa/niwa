import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  transpilePackages: [
    "@niwa/ui",
    "@niwa/auth",
    "@niwa/api-client",
    "@niwa/media",
    "@niwa/pustaka-validators",
  ],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

initOpenNextCloudflareForDev();

export default nextConfig;
