import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

const baseSecurityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  ...(isProd ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }] : []),
];

/**
 * The sandbox runner is embedded with sandbox="allow-scripts" (opaque origin). It may
 * eval learner code and compile wasm, but it can only talk to the app's static assets
 * and the Pyodide CDN — never to /api (which also rejects the "null" origin).
 */
const sandboxCsp = [
  `default-src 'none'`,
  `script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' blob: https://cdn.jsdelivr.net`,
  `worker-src blob:`,
  `connect-src 'self' https://cdn.jsdelivr.net`,
  `style-src 'unsafe-inline'`,
  `img-src data: blob: https:`,
  `font-src data:`,
  `base-uri 'none'`,
  `form-action 'none'`,
  `frame-ancestors 'self'`,
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  // The floating dev indicator sits over the solver's Run button.
  devIndicators: false,
  // Pin the workspace root so stray lockfiles in parent directories are ignored.
  outputFileTracingRoot: process.cwd(),
  turbopack: { root: process.cwd() },
  async headers() {
    return [
      { source: '/:path*', headers: baseSecurityHeaders },
      {
        source: '/sandbox/:path*',
        headers: [
          { key: 'Content-Security-Policy', value: sandboxCsp },
          { key: 'Cache-Control', value: 'no-cache' },
        ],
      },
      {
        // Fetched from the opaque-origin sandbox worker (sql.js wasm), so CORS is required.
        source: '/vendor/:path*',
        headers: [
          { key: 'Access-Control-Allow-Origin', value: '*' },
          { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
          { key: 'Cache-Control', value: 'public, max-age=86400' },
        ],
      },
      { source: '/monaco/:path*', headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, immutable' }] },
    ];
  },
};

export default nextConfig;
