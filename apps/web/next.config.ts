import type { NextConfig } from "next";

const config: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  async rewrites() {
    return { beforeFiles: [{ source: "/", destination: "/sky-tear.html" }], afterFiles: [], fallback: [] };
  },
  experimental: { externalDir: true },
  transpilePackages: []
};

export default config;
