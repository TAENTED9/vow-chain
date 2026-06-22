import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  // A stray lockfile in a parent dir made Next infer the wrong workspace root.
  // Pin it to this project so local + Vercel builds agree.
  turbopack: {
    root: path.join(__dirname),
  },
};

export default nextConfig;
