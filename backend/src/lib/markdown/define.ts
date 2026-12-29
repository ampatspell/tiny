import type { Component, ComponentProps, Snippet } from 'svelte';
import type { BundledTheme } from 'shiki/themes';
import type * as v from 'valibot';
import type { Any } from '#lib/utils/utils.js';

/** A component markdown can use: its Svelte component, and the schema its attributes are checked against. */
export type MarkdownComponentDefinition<C extends Component<Any> = Component<Any>> = {
  /** Renders the component. What markdown writes between its tags comes as `children`. */
  component: C;
  /**
   * Checks the attributes, and gives the component's props: a string each, `true` for one without a value
   * (`<Foo open />`). Without one, the attributes are passed as they are.
   */
  schema?: v.GenericSchema<Any, Omit<ComponentProps<C>, 'children'>>;
};

/** Defines a component markdown can use: its Svelte component, and a schema giving its props from the attributes. */
export const component = <C extends Component<Any>>(definition: MarkdownComponentDefinition<C>) => {
  return definition;
};

/**
 * A theme for highlighted code: one of Shiki's by name, such as `github-light`, or a function that imports one of the
 * app's own, a TextMate theme as JSON, such as VS Code's: `() => import('./themes/mine.json')`. It resolves to the theme
 * or a module whose default export is one. Its shape isn't checked here, as TypeScript types a JSON file's `type` as any
 * string: Shiki reads it as it loads, and a theme that doesn't load leaves code plain.
 */
export type MarkdownTheme = BundledTheme | (() => Promise<object>);

/** How markdown highlights fenced code. */
export type MarkdownHighlightOptions = {
  /**
   * The theme, on a light page and on a dark one. Without it, there's one for each: `light` and `dark`'s `highlight` in
   * `src/tiny/theme.ts`, `one-light` and `nord` unless they're set.
   */
  theme?: MarkdownTheme;
};

/** A variant of markdown. */
export type MarkdownDefinition = {
  /** The components it can use, by name: what a tag such as `<Goose name="Zeeba" />` renders. */
  components?: Record<string, MarkdownComponentDefinition>;
  /** How it highlights fenced code: in the themes of `src/tiny/theme.ts` without it; `false` leaves code plain. */
  highlight?: MarkdownHighlightOptions | false;
  /**
   * Its styles, as a component: markdown renders inside it, given as `children`, in tiny's `<div class="markdown">`. Not
   * used in the admin, which has its own styles.
   */
  theme?: Component<{ children: Snippet }>;
};

/** Defines a variant of markdown: its components, how it highlights fenced code, and its theme, each optional. */
export const markdown = (definition: MarkdownDefinition) => {
  return definition;
};

/**
 * The variants of markdown, by name, each with its components, how it highlights fenced code, and its theme. The default
 * export of `src/tiny/markdown.ts`:
 *
 *   import { component, defineMarkdown, markdown } from '@ampatspell/tiny/markdown/define';
 *   import * as v from 'valibot';
 *   import Docs from './markdown/docs.svelte';
 *   import Goose from './markdown/goose.svelte';
 *
 *   export default defineMarkdown(() => ({
 *     default: markdown({
 *       components: {
 *         Goose: component({ component: Goose, schema: v.object({ name: v.string() }) }),
 *       },
 *       highlight: { theme: 'github-light' },
 *     }),
 *     docs: markdown({ highlight: { theme: 'nord' }, theme: Docs }),
 *     comments: markdown({ components: {}, highlight: false }),
 *   }));
 *
 * `<Markdown variant="docs" />` renders in one, and `<Markdown />` in `default`. An option a variant doesn't have is
 * `default`'s, and one it has replaces it, whole. Without `default`, or the file, markdown has no components, and code is
 * highlighted as in the admin, in a light and a dark theme, which `src/tiny/theme.ts` can set. In the admin, a variant has
 * only its components: the styles are the admin's, and code is always in those themes.
 */
export const defineMarkdown = <V extends Record<string, MarkdownDefinition>>(cb: () => V) => {
  return cb();
};
