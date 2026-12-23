import { resolve } from '$app/paths';
import type { PageGroup } from '#lib/site/links.js';
import { groups } from './modules.js';

/** The modules' pages, for their navigation and overview. */
export const getApiLinks = () => {
  return groups.map(({ title, modules }): PageGroup => {
    const links = modules.map((module) => {
      return { ...module, href: resolve('/(site)/api/[...name=module]', { name: module.name }) };
    });
    return { title, links };
  });
};
