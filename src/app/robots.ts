import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/site';

// Nothing is disallowed here: the briefs carry a noindex tag, and a crawler has to reach a page to read it.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
