import { components, highlight, theme, variants } from 'virtual:tiny/markdown';
import type { MarkdownOptions } from './define';

// The `default` variant's options, those beside `variants`
const defaults = { components, highlight, theme } as MarkdownOptions;
const named = variants as Record<string, MarkdownOptions>;

/**
 * A variant's options: `default`'s, and the variant's own in place of them, option by option. Gives `error` instead for a
 * name `src/tiny/markdown.ts` doesn't have.
 */
export const optionsOf = (variant: string) => {
  if (variant === 'default') {
    return { options: defaults };
  }
  if (!Object.hasOwn(named, variant)) {
    return { error: `Unknown markdown variant '${variant}'` };
  }
  return { options: { ...defaults, ...named[variant] } };
};
