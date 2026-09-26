import { useEffect } from 'react';

const SITE = 'https://veermehta.dev';

function setMeta(attribute, key, content) {
  let el = document.head.querySelector(`meta[${attribute}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attribute, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

// Per-route document head: the SPA ships one index.html, so titles,
// descriptions, canonicals and social cards are applied on navigation.
export default function Seo({ title, description, path = '/', noindex = false }) {
  useEffect(() => {
    const url = `${SITE}${path}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);

    // Written on every route, so navigating away from a noindex one puts it
    // back — nginx serves index.html with a 200 for unknown paths, so without
    // this a mistyped URL is a soft 404 that crawlers happily index.
    setMeta(
      'name',
      'robots',
      noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'
    );

    const existing = document.head.querySelector('link[rel="canonical"]');
    if (noindex) {
      // A 404 has no canonical URL of its own, and keeping the previous
      // route's would point crawlers at the wrong page.
      existing?.remove();
      return;
    }

    const canonical = existing ?? document.createElement('link');
    if (!existing) {
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [title, description, path, noindex]);

  return null;
}
