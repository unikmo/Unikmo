export default function SiteEntityJsonLd() {
  const entityGraph = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': 'https://www.unikmo.com/#organization',
        name: 'UNIKMO',
        legalName: 'PlanetHike OÜ',
        url: 'https://www.unikmo.com/',
        description:
          'UNIKMO creates branded physical keepsakes and personalized guest experiences for luxury hotels and resorts.',
        email: 'hello@unikmo.com',
        address: {
          '@type': 'PostalAddress',
          streetAddress: 'Järvevana tee 9',
          addressLocality: 'Tallinn',
          addressRegion: 'Harju',
          postalCode: '11314',
          addressCountry: 'EE',
        },
        contactPoint: {
          '@type': 'ContactPoint',
          email: 'hello@unikmo.com',
          contactType: 'customer support',
          url: 'https://www.unikmo.com/contact',
          availableLanguage: 'en',
        },
        logo: {
          '@type': 'ImageObject',
          '@id': 'https://www.unikmo.com/#logo',
          url: 'https://www.unikmo.com/unikmo-logo-header.png',
          contentUrl: 'https://www.unikmo.com/unikmo-logo-header.png',
          caption: 'UNIKMO',
        },
        brand: { '@id': 'https://www.unikmo.com/#brand' },
      },
      {
        '@type': 'Brand',
        '@id': 'https://www.unikmo.com/#brand',
        name: 'UNIKMO',
        url: 'https://www.unikmo.com/',
        description:
          'A signature hotel card connecting a personal welcome to a private digital keepsake.',
        logo: { '@id': 'https://www.unikmo.com/#logo' },
      },
      {
        '@type': 'WebSite',
        '@id': 'https://www.unikmo.com/#website',
        url: 'https://www.unikmo.com/',
        name: 'UNIKMO',
        description:
          'Official website for UNIKMO luxury hospitality keepsakes and guest experiences.',
        publisher: { '@id': 'https://www.unikmo.com/#organization' },
        inLanguage: 'en',
        hasPart: [
          {
            '@type': 'WebPage',
            url: 'https://www.unikmo.com/faq',
            name: 'UNIKMO FAQ',
          },
          {
            '@type': 'WebPage',
            url: 'https://www.unikmo.com/contact',
            name: 'Contact UNIKMO',
          },
        ],
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(entityGraph) }}
    />
  );
}
