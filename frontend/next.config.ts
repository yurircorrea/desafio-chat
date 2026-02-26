import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",

  typescript: {
    ignoreBuildErrors: true,
  },

  reactCompiler: true,
};

export default nextConfig;
