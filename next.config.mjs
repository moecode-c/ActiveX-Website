/** @type {import('next').NextConfig} */
const nextConfig = {
  // A second dev server (or a build run while one is up) needs its own output
  // folder, or the two overwrite each other's files and both start failing.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**.r2.dev" },
      { protocol: "https", hostname: "images.unsplash.com" },
    ],
  },
  experimental: {
    serverActions: { bodySizeLimit: "4mb" },
  },
};

export default nextConfig;
