import type { resolve } from '$app/paths';

/** A page of a section, such as the docs, in its navigation and overview. */
export type PageLink = {
  /** Its name in URLs, the route's `name`. */
  name: string;
  /** Its title. */
  title: string;
  /** What it covers, in a sentence. */
  description: string;
  /** Its URL. */
  href: ReturnType<typeof resolve>;
};

/** Pages of a section shown together. */
export type PageGroup = {
  /** Its title. */
  title: string;
  /** Its pages, in the order they're shown. */
  links: PageLink[];
};
