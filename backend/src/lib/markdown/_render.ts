import * as v from 'valibot';
import type { Properties } from 'hast';
import type { MdxJsxFlowElementHast, MdxJsxTextElementHast } from 'mdast-util-mdx-jsx';
import { components } from 'virtual:tiny/markdown';
import type { MarkdownComponentDefinition } from './define';

const definitions = components as Record<string, MarkdownComponentDefinition>;

// A hast property's HTML attribute name: `className` → `class`, `dataFoo` → `data-foo`, `colSpan` → `colspan`
const attributeName = (property: string) => {
  if (property === 'className') {
    return 'class';
  }
  if (property === 'htmlFor') {
    return 'for';
  }
  if (/^(data|aria)[A-Z]/.test(property)) {
    return property.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  }
  return property.toLowerCase();
};

/** An element's HTML attributes, from its hast properties: lists joined with spaces, those that are off left out. */
export const attributes = (properties: Properties) => {
  return Object.fromEntries(
    Object.entries(properties).flatMap(([property, value]) => {
      if (value === undefined || value === null || value === false) {
        return [];
      }
      return [[attributeName(property), Array.isArray(value) ? value.join(' ') : value]];
    }),
  );
};

/**
 * The component a markdown tag renders, and its props: its attributes, checked against its schema. Gives `error` instead
 * for a tag `src/tiny/markdown.ts` doesn't define, or attributes it won't take, `variant` among them, which is tiny's
 * prop: the variant the component renders in. Neither for a fragment (`<>…</>`).
 */
export const resolve = (element: MdxJsxFlowElementHast | MdxJsxTextElementHast) => {
  const { name } = element;
  if (name === null) {
    return {};
  }
  const definition = Object.hasOwn(definitions, name) ? definitions[name] : undefined;
  if (!definition) {
    return { error: `Unknown component <${name}>` };
  }
  const values: Record<string, string | true> = {};
  for (const attribute of element.attributes) {
    // `{…}`, as an attribute or its value; `null` is the value of one without (`<Foo open />`)
    if (
      attribute.type === 'mdxJsxExpressionAttribute' ||
      (attribute.value !== null && typeof attribute.value === 'object')
    ) {
      return { error: `<${name}> takes text attributes only, such as name="value"` };
    }
    if (attribute.name === 'variant') {
      return { error: `<${name}>: variant is the one markdown renders in, not an attribute` };
    }
    values[attribute.name] = attribute.value ?? true;
  }
  if (!definition.schema) {
    return { component: definition.component, props: values };
  }
  const result = v.safeParse(definition.schema, values);
  if (!result.success) {
    return { error: `<${name}>: ${v.summarize(result.issues)}` };
  }
  return { component: definition.component, props: result.output };
};
