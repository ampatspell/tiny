import { variants } from 'virtual:tiny/markdown';
import type { MarkdownDefinition } from './define';

const named = variants as Record<string, MarkdownDefinition>;

/**
 * A variant's options: `default`'s, and the variant's own in place of them, option by option. Gives `error` instead for a
 * name `src/tiny/markdown.ts` doesn't have, but for `default`, which has no options then.
 */
export const optionsOf = (variant: string) => {
  if (variant !== 'default' && !Object.hasOwn(named, variant)) {
    return { error: `Unknown markdown variant '${variant}'` };
  }
  return { options: { ...named.default, ...named[variant] } };
};
