import type { NextConfig } from "next";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Sign-in goes through this site's own address, because Safari blocks cookies
  // set by the API's address. Everything else calls the API directly.
  async rewrites() {
    return [
      {
        source: "/api/v1/auth/:path*",
        destination: `${API_URL}/api/v1/auth/:path*`,
      },
    ];
  },
};

export default nextConfig;
