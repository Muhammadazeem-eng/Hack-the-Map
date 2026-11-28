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
  // Do not announce which framework runs the site.
  poweredByHeader: false,
  partialPrefetching: true,
  // These packages must run as plain Node modules, not be bundled.
  serverExternalPackages: ["@react-pdf/renderer", "pg"],
  // The PDF route reads these files from disk, so they must ship with it when deployed.
  outputFileTracingIncludes: {
    "/api/guide/pdf": ["./public/fonts/*.ttf", "./public/brand/arrels-logo.png"],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // Browsers must not guess a different content type than the one sent.
          { key: "X-Content-Type-Options", value: "nosniff" },
          // Other sites learn only our domain, never the page a visitor came from.
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
      {
        // Pages opened from a secret link must never pass that link on to another site.
        source: "/:locale/submit/:path*",
        headers: [{ key: "Referrer-Policy", value: "no-referrer" }],
      },
      {
        // The public guide can be embedded in the sites listed above.
        source: "/((?!admin).*)",
        headers: [
          { key: "Content-Security-Policy", value: `frame-ancestors ${embedOrigins}` },
          // Location only for our own pages, for the "show where I am" button. The
          // position stays in the browser. An embedding site must add allow="geolocation".
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self), payment=()" },
        ],
      },
      {
        // The back office can never be framed, which blocks clickjacking.
        source: "/admin/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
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
