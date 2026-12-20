const isProd = process.env.NODE_ENV === 'production';

// No script-src/style-src on purpose: Next.js injects inline scripts, so only directives that cannot break it are set.
const baseHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  ...(isProd ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' }] : []),
];

const publicRouteRedirects = [
  { source: '/brands/:path*', destination: '/menu/', permanent: true },
  { source: '/catalog/:path*', destination: '/menu/', permanent: true },
  { source: '/club/:path*', destination: '/about/', permanent: true },
  { source: '/events/:path*', destination: '/about/', permanent: true },
  { source: '/humidor/:path*', destination: '/menu/', permanent: true },
  { source: '/visit/:path*', destination: '/contact/', permanent: true },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  trailingSlash: true,
  distDir: process.env.NEXT_DIST_DIR || '.next',
  images: {
    unoptimized: true,
  },
  async redirects() {
    return publicRouteRedirects;
  },
  async headers() {
    return [
      { source: '/:path*', headers: baseHeaders },
      { source: '/admin/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

module.exports = nextConfig;
