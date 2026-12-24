import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Keep unoptimized output so already-uploaded ImgBB URLs continue to load unchanged,
    // while declaring trusted remote hosts for any future next/image adoption.
    unoptimized: true,
    remotePatterns: [
      { protocol: "https", hostname: "i.ibb.co" },
      { protocol: "https", hostname: "ibb.co" },
      { protocol: "https", hostname: "images.unsplash.com" },
      { protocol: "https", hostname: "avatars.githubusercontent.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
    ],
  },
};

export default nextConfig;
