import type { NextConfig } from "next";
import { blobHost } from "./lib/media/config";

const mediaHost = blobHost();

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Development prints the arguments of server actions, and one of them is a new password.
  logging: { serverFunctions: false },
  images: {
    // Only our own file store, so nobody can resize other sites' images through this one.
    remotePatterns: mediaHost ? [{ protocol: "https", hostname: mediaHost, pathname: "/medias/**" }] : [],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Referrer-Policy", value: "same-origin" },
        ],
      },
    ];
  },
};

export default nextConfig;
