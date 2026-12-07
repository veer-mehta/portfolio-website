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

export default function Seo({ title, description, path = '/', image = '/og-image.jpg', noindex = false }) {
  useEffect(() => {
    const url = `${SITE}${path}`;

    document.title = title;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', title);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('name', 'twitter:title', title);
    setMeta('name', 'twitter:description', description);
    setMeta('property', 'og:image', `${SITE}${image}`);
    setMeta('name', 'twitter:image', `${SITE}${image}`);

    setMeta(
      'name',
      'robots',
      noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large'
    );

    const existing = document.head.querySelector('link[rel="canonical"]');
    if (noindex) {
      existing?.remove();
      return;
    }

    const canonical = existing ?? document.createElement('link');
    if (!existing) {
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
  }, [title, description, path, image, noindex]);

  return null;
}
