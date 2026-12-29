/** @type {import('next').NextConfig} */
const noIndex = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' }];

const nextConfig = {
  output: 'standalone',
  experimental: {
    serverActions: {
      bodySizeLimit: '1gb',
    },
  },
  // Temporarily pause consumer acquisition, without changing existing orders,
  // memories, QR routes, payment callbacks, or hotel services.
  async redirects() {
    return [
      '/test', '/preview', '/curated', '/corporate', '/cruise',
      '/thoughtful-gifts', '/sentimental-gifts',
      '/personalized-birthday-gifts', '/personalized-anniversary-gifts',
      '/long-distance-gifts', '/personalized-video-message', '/qr-code-gift',
    ].map(source => ({ source, destination: '/', permanent: false }));
  },
  async headers() {
    return [
      { source: '/admin', headers: noIndex },
      { source: '/admin/:path*', headers: noIndex },
      { source: '/partner', headers: noIndex },
      { source: '/partner/:path*', headers: noIndex },
      { source: '/r/:path*', headers: [...noIndex, { key: 'Referrer-Policy', value: 'no-referrer' }] },
      { source: '/api/admin/:path*', headers: noIndex },
      { source: '/api/partner/:path*', headers: noIndex },
    ];
  },
};

module.exports = nextConfig;
