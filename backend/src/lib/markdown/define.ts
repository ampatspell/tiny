import type { Component, ComponentProps } from 'svelte';
import type { BundledTheme } from 'shiki/themes';
import type * as v from 'valibot';
import type { Any } from '#lib/utils/utils.js';

/** A component markdown can use: its Svelte component, and the schema its attributes are checked against. */
export type MarkdownComponent<C extends Component<Any> = Component<Any>> = {
  /** Renders the component. What markdown writes between its tags comes as `children`. */
  component: C;
  /**
   * Checks the attributes, and gives the component's props: a string each, `true` for one without a value
   * (`<Foo open />`). Without one, the attributes are passed as they are.
   */
  schema?: v.GenericSchema<Any, Omit<ComponentProps<C>, 'children'>>;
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
 * string: Shiki reads it as it loads, and a theme that doesn't load leaves code plain. `false` leaves code plain.
 */
export type MarkdownTheme = BundledTheme | (() => Promise<object>) | false;

/**
 * How markdown highlights fenced code: with `theme`, or with one of `themes`, by the name markdown is parsed with.
 * `default` is `theme`, and so is `backend`, the admin's, unless `themes` has it.
 */
export type MarkdownHighlightOptions<T> = {
  /** The default theme. Without it, tiny's, which has the colors of ember-cli-zuglet's website. */
  theme?: MarkdownTheme;
  /** Themes by name, such as `docs: 'nord'`, for `<Markdown highlight="docs" />`. Not `default`, which is `theme`. */
  themes?: T & { default?: never };
};

/**
 * The components markdown can use, by name: what a tag such as `<Goose name="Zeeba" />` renders, and how it highlights
 * fenced code. The default export of `src/tiny/markdown.ts`:
 *
 *   import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
 *   import * as v from 'valibot';
 *   import Goose from './markdown/goose.svelte';
 *
 *   export default defineMarkdown({
 *     components: {
 *       Goose: component({ component: Goose, schema: v.object({ name: v.string() }) }),
 *     },
 *     highlight: {
 *       theme: 'github-light',
 *       themes: { docs: 'nord', email: false },
 *     },
 *   });
 *
 * Without `highlight`, code is highlighted in tiny's theme; `highlight: false` leaves it plain. Without the file,
 * markdown has no components.
 */
export const defineMarkdown = <
  C extends Record<string, MarkdownComponentDefinition> = Record<never, never>,
  T extends Record<string, MarkdownTheme> = Record<never, never>,
>(markdown: {
  components?: C;
  highlight?: MarkdownHighlightOptions<T> | false;
}) => {
  return markdown;
};
