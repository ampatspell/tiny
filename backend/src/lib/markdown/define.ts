import type { Component, ComponentProps } from 'svelte';
import type { BundledTheme } from 'shiki/themes';
import type * as v from 'valibot';
import type { Any } from '#lib/utils/utils.js';

/** A component markdown can use: its Svelte component, and the schema its attributes are checked against. */
export type MarkdownComponent<C extends Component<Any> = Component<Any>> = {
  /**
   * Renders the component. What markdown writes between its tags comes as `children`, and the variant it's rendered in
   * as `variant`.
   */
  component: C;
  /**
   * Checks the attributes, and gives the component's props, without `children` and `variant`: a string each, `true` for
   * one without a value (`<Foo open />`). Without one, the attributes are passed as they are.
   */
  schema?: v.GenericSchema<Any, Omit<ComponentProps<C>, 'children' | 'variant'>>;
};

/** Defines a component markdown can use: its Svelte component, and a schema giving its props from the attributes. */
export const component = <C extends Component<Any>>(options: MarkdownComponent<C>) => {
  return options;
};

/** A component as `component()` defines it. */
export type MarkdownComponentDefinition = ReturnType<typeof component>;

/**
 * A theme for highlighted code: one of Shiki's by name, such as `github-light`, or a function that imports one of the
 * app's own, a TextMate theme as JSON, such as VS Code's: `() => import('./themes/mine.json')`. It resolves to the theme
 * or a module whose default export is one. Its shape isn't checked here, as TypeScript types a JSON file's `type` as any
 * string: Shiki reads it as it loads, and a theme that doesn't load leaves code plain.
 */
export type MarkdownTheme = BundledTheme | (() => Promise<object>);

/** How a variant highlights fenced code. */
export type MarkdownHighlight = {
  /** The colors of the code, and of its block's background. */
  theme: MarkdownTheme;
};

/** A variant's options: markdown in it renders with them. */
export type MarkdownOptions = {
  /** Highlights fenced code with a theme; without one, or with `false`, code is plain. */
  highlight?: MarkdownHighlight | false;
};

/**
 * What `src/tiny/markdown.ts` defines: the components, and either the variants' options, by name, or, without
 * `variants`, the options beside `components`, which are `default`'s.
 */
export type MarkdownDefinition<C, V> = { components?: C } & (
  ({ variants: V } & { [K in keyof MarkdownOptions]?: never }) | ({ variants?: never } & MarkdownOptions)
);

/**
 * The components markdown can use, by name: what a tag such as `<Goose name="Zeeba" />` renders, and the variants markdown
 * renders in, each with its options. The default export of `src/tiny/markdown.ts`:
 *
 *   import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
 *   import * as v from 'valibot';
 *   import Goose from './markdown/goose.svelte';
 *
 *   export default defineMarkdown({
 *     components: {
 *       Goose: component({ component: Goose, schema: v.object({ name: v.string() }) }),
 *     },
 *     variants: {
 *       default: { highlight: { theme: 'github-light' } },
 *       docs: { highlight: { theme: 'nord' } },
 *     },
 *   });
 *
 * A variant's options are `default`'s, and its own over them, option by option. Without `variants`, the options beside
 * `components` are `default`'s. Without it, markdown has no components, and code is plain.
 */
export const defineMarkdown = <
  C extends Record<string, MarkdownComponentDefinition> = Record<never, never>,
  V extends Record<string, MarkdownOptions> = Record<never, never>,
>(
  markdown: MarkdownDefinition<C, V>,
) => {
  return markdown as { components?: C; variants?: V } & MarkdownOptions;
};

/** A variant's options, by its name. */
export type MarkdownVariants = Record<string, MarkdownOptions>;
