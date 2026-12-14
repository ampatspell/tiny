import type { Component, ComponentProps } from 'svelte';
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
 * The components markdown can use, by name: what a tag such as `<Goose name="Zeeba" />` renders. The default export of
 * `src/tiny/markdown.ts`:
 *
 *   import { component, defineMarkdown } from '@ampatspell/tiny/markdown/define';
 *   import * as v from 'valibot';
 *   import Goose from './markdown/goose.svelte';
 *
 *   export default defineMarkdown(() => ({
 *     Goose: component({ component: Goose, schema: v.object({ name: v.string() }) }),
 *   }));
 *
 * Without it, markdown has no components.
 */
export const defineMarkdown = <C extends Record<string, MarkdownComponentDefinition>>(cb: () => C) => {
  return cb();
};
