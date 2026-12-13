// Finding nodes in a script's AST, as sv-utils parses it.
import type { AstTypes } from '@sveltejs/sv-utils';

type Node = AstTypes.Node;
type Program = AstTypes.Program;

/** A node's keys that say where it is in its source, not what it is. */
const POSITIONS = new Set(['start', 'end', 'loc', 'range']);

const isNode = (value: unknown): value is Node => {
  return typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string';
};

/** The nodes `node` holds, directly. */
const children = (node: Node) => {
  return Object.entries(node).flatMap(([key, value]): Node[] => {
    if (POSITIONS.has(key)) {
      return [];
    }
    if (Array.isArray(value)) {
      return value.filter(isNode);
    }
    return isNode(value) ? [value] : [];
  });
};

/** The first node in `root`, itself included, that `test` matches, depth first. */
export const findNode = <T extends Node>(root: Node, test: (node: Node) => node is T): T | undefined => {
  if (test(root)) {
    return root;
  }
  for (const child of children(root)) {
    const found = findNode(child, test);
    if (found) {
      return found;
    }
  }
  return undefined;
};

/** Whether `node` calls the function named `name`: `name(…)`. */
export const isCallTo = (node: Node | null | undefined, name: string): node is AstTypes.CallExpression => {
  return node?.type === 'CallExpression' && node.callee.type === 'Identifier' && node.callee.name === name;
};

/** The first call to the function named `name` in `root`: `name(…)`. */
export const findCall = (root: Node, name: string) => {
  return findNode(root, (node): node is AstTypes.CallExpression => {
    return isCallTo(node, name);
  });
};

/** A property's key: `name` in `name: …` or `'name': …`; `undefined` for a computed one or a spread. */
export const keyOf = (property: AstTypes.ObjectExpression['properties'][number]) => {
  if (property.type !== 'Property' || property.computed) {
    return undefined;
  }
  if (property.key.type === 'Identifier') {
    return property.key.name;
  }
  return property.key.type === 'Literal' ? String(property.key.value) : undefined;
};

/** `program`'s import declarations. */
export const importsOf = (program: Program) => {
  return program.body.filter((node): node is AstTypes.ImportDeclaration => {
    return node.type === 'ImportDeclaration';
  });
};
