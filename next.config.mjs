/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
