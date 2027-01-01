import type { MetadataRoute } from 'next';

export default function sitemap(): MetadataRoute.Sitemap {
  const base = 'https://www.unikmo.com';
  const now = new Date();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: 'weekly', priority: 1 },
    { url: `${base}/airlines`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    ...['faq', 'contact', 'privacy', 'cookies', 'terms', 'imprint'].map(slug => ({
      url: `${base}/${slug}`, lastModified: now, changeFrequency: 'monthly' as const, priority: 0.3,
    })),
  ];
}
