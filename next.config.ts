import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    // Destination photos from Unsplash (free to use under the Unsplash License).
    // Place photos from Wikimedia Commons, shown with a Wikipedia credit.
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" },
    ],
  },
};

export default nextConfig;
