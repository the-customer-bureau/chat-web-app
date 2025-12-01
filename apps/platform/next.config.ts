import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@platform/agents", "@platform/ui"],
};

export default nextConfig;
