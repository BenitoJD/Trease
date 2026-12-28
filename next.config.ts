import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Produces .next/standalone (server.js + traced node_modules) for the Docker image.
  output: "standalone",
  images: {
    formats: ["image/avif", "image/webp"],
  },
  poweredByHeader: false,
};

export default nextConfig;
