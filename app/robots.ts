import type { MetadataRoute } from 'next';

const privateRoutes = ['/admin', '/api', '/unlock', '/upload', '/partner', '/r/'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/airlines'],
        disallow: privateRoutes,
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: ['/', '/airlines'],
        disallow: privateRoutes,
      },
      {
        userAgent: 'PerplexityBot',
        allow: ['/', '/airlines'],
        disallow: privateRoutes,
      },
    ],
    sitemap: 'https://www.unikmo.com/sitemap.xml',
  };
}
