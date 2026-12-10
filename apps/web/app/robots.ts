import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/p/'],
      disallow: ['/c/', '/painel', '/auth/', '/api/', '/demo'],
    },
  };
}
