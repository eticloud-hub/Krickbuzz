import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  allowedDevOrigins: [
    "192.190.1.68",
    "localhost",
    "127.0.0.1",
    "192.168.*.*",
    "192.190.*.*",
  ],
};

export default nextConfig;
