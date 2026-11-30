import type { NextConfig } from "next";

const isGithubPages = process.env.GITHUB_PAGES === "true";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  devIndicators: false,
  ...(isGithubPages
    ? {
        output: "export",
        basePath: "/brandtalks-media1",
        images: { unoptimized: true },
      }
    : {}),
};

export default nextConfig;
