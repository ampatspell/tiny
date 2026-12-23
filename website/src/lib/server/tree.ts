// Throws if imported on the client
import '$app/server';
import type { MarkdownTree } from '@ampatspell/tiny/markdown/parse';

type Node = MarkdownTree | MarkdownTree['children'][number];

/** An element of a markdown tree. */
export type Element = Extract<Node, { type: 'element' }>;

/** A heading of a page. */
export type Heading = {
  /** What a link to it ends with, after `#`: the same as on GitHub. */
  id: string;
  /** Its text. */
  text: string;
  /** 1 to 6, as in `h2`. */
  level: number;
};

/** The elements in `node`, itself included, in the order they're in. */
export const elementsOf = (node: Node): Element[] => {
  const children = 'children' in node ? node.children.flatMap(elementsOf) : [];
  return node.type === 'element' ? [node, ...children] : children;
};

const textOf = (node: Node): string => {
  if ('children' in node) {
    return node.children.map(textOf).join('');
  }
  return node.type === 'text' ? node.value : '';
};

/** Gives each heading an `id`, as GitHub makes them, which the docs' links count on: `createTiny()` → `createtiny`. */
export const addIds = (elements: Element[]) => {
  const counts = new Map<string, number>();
  return elements
    .filter((element) => /^h[1-6]$/.test(element.tagName))
    .map((element): Heading => {
      const text = textOf(element);
      const base = text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .replace(/\s/g, '-');
      const count = counts.get(base) ?? 0;
      counts.set(base, count + 1);
      const id = count ? `${base}-${count}` : base;
      element.properties.id = id;
      return { id, text, level: Number(element.tagName.slice(1)) };
    });
};
