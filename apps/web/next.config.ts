import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  allowedDevOrigins: ["127.0.0.1"],
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/sky-tear.html" }], afterFiles: [], fallback: [] };
  },
  experimental: { externalDir: true },
  transpilePackages: []
};

export default config;
