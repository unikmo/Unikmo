/** @type {import('next').NextConfig} */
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
};

module.exports = nextConfig;
