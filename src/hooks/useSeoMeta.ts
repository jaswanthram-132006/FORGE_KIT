import { useEffect } from 'react';

export interface SeoMetaOptions {
  title: string;
  description: string;
  path?: string;
}

function upsertMeta(attrName: 'name' | 'property', attrValue: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(`meta[${attrName}="${attrValue}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attrName, attrValue);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string) {
  let el = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function useSeoMeta({ title, description, path }: SeoMetaOptions) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('property', 'og:title', title);
    upsertMeta('property', 'og:description', description);
    upsertMeta('property', 'og:type', 'website');

    const normalizedPath =
      path !== undefined
        ? path.startsWith('/')
          ? path
          : `/${path}`
        : window.location.pathname;
    const canonicalUrl = `${window.location.origin}${normalizedPath}`;
    upsertCanonical(canonicalUrl);
  }, [title, description, path]);
}
