import { resolve } from '$app/paths';
import type { PageGroup } from '#lib/site/links.js';
import { groups } from './docs.js';

/** The docs' pages, for their navigation and overview. */
export const getDocsLinks = () => {
  return groups.map(({ title, docs }): PageGroup => {
    return {
      title,
      links: docs.map((doc) => ({ ...doc, href: resolve('/(site)/docs/[name=doc]', { name: doc.name }) })),
    };
  });
};
