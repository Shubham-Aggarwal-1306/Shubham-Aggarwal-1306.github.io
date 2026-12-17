/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // the site's one stylesheet goes inside each page, so a phone paints the
  // words without a second round trip for it (speed test, Dec 17 2026)
  experimental: { inlineCss: true },
  async rewrites() {
    return [
      // Markdown copies of each page for AI agents (ticket 22).
      { source: "/work/:slug.md", destination: "/md/work/:slug" },
      { source: "/plain.md", destination: "/index.md" },
      { source: "/how-the-radio-works.md", destination: "/md/radio" },
    ];
  },
};

export default nextConfig;
