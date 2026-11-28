import type { NextConfig } from "next";

// Sites that may show the guide inside a frame. Arrels' website is always allowed;
// add more with EMBED_ALLOWED_ORIGINS="https://example.org https://other.example".
const embedOrigins = [
  "'self'",
  "https://www.arrelsfundacio.org",
  "https://arrelsfundacio.org",
  ...(process.env.EMBED_ALLOWED_ORIGINS ?? "").split(/\s+/).filter(Boolean),
].join(" ");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // These packages must run as plain Node modules, not be bundled.
  serverExternalPackages: ["@react-pdf/renderer", "pg"],
  async headers() {
    return [
      {
        // The public guide can be embedded in the sites listed above.
        source: "/((?!admin).*)",
        headers: [{ key: "Content-Security-Policy", value: `frame-ancestors ${embedOrigins}` }],
      },
      {
        // The back office can never be framed, which blocks clickjacking.
        source: "/admin/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
