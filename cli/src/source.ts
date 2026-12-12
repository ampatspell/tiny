// Editing an app's TypeScript and JavaScript files in place, with ts-morph. Its structural edits are used where they
// keep the file's layout (imports, parameters); text is inserted where they wouldn't (properties, elements), so
// the rest of the file keeps its formatting. Nodes are forgotten after an edit: find them again for the next.
import {
  IndentationText,
  Node,
  Project,
  QuoteKind,
  SyntaxKind,
  type ArrayLiteralExpression,
  type CallExpression,
  type ImportDeclaration,
  type ObjectBindingPattern,
  type ObjectLiteralExpression,
  type SourceFile,
} from 'ts-morph';

const project = new Project({
  useInMemoryFileSystem: true,
  compilerOptions: { allowJs: true },
  manipulationSettings: { quoteKind: QuoteKind.Single, indentationText: IndentationText.TwoSpaces },
});

/** How many files were parsed: each is in a folder of its own, so parsing one never replaces another. */
let parsed = 0;

/** `source` as the file `fileName` (its base name), TypeScript or JavaScript by its extension. */
export const parse = (fileName: string, source: string) => {
  parsed += 1;
  return project.createSourceFile(`/${parsed}/${fileName}`, source);
};

/** The first call to the function named `name` in `file`: `name(…)`. */
export const findCall = (file: SourceFile, name: string) => {
  return file.getDescendantsOfKind(SyntaxKind.CallExpression).find((call) => {
    return isCallTo(call, name);
  });
};

/** Whether `node` calls the function named `name`: `name(…)`. */
export const isCallTo = (node: Node | undefined, name: string): node is CallExpression => {
  return (
    Node.isCallExpression(node) && Node.isIdentifier(node.getExpression()) && node.getExpression().getText() === name
  );
};

/** The module each of `file`'s imports is from. */
export const importsOf = (file: SourceFile) => {
  return file.getImportDeclarations().map((node) => {
    return { node, from: node.getModuleSpecifierValue() };
  });
};

/** The names an import declaration brings in: its default, its namespace and its named imports (as aliased). */
export const namesOf = (node: ImportDeclaration) => {
  return [
    node.getDefaultImport()?.getText(),
    node.getNamespaceImport()?.getText(),
    ...node.getNamedImports().map((each) => {
      return each.getAliasNode()?.getText() ?? each.getName();
    }),
  ].filter((name): name is string => {
    return name !== undefined;
  });
};

/**
 * Adds the import `statements` that bring in a name `file` doesn't import yet, after its last import (or first if it
 * has none). Resolves to those added.
 */
export const addMissingImports = (file: SourceFile, statements: string[]) => {
  const imported = new Set(file.getImportDeclarations().flatMap(namesOf));
  const missing = statements.filter((statement) => {
    const declarations = parse('import.ts', statement).getImportDeclarations();
    return declarations.flatMap(namesOf).some((name) => {
      return !imported.has(name);
    });
  });
  if (missing.length > 0) {
    const last = file.getImportDeclarations().at(-1);
    file.insertStatements(last ? last.getChildIndex() + 1 : 0, missing);
  }
  return missing;
};

/** The line `node` starts on. */
const lineOf = (node: Node) => {
  return node.getStartLineNumber();
};

/** The column `node` starts at, as spaces. */
export const indentOf = (node: Node) => {
  const file = node.getSourceFile();
  return ' '.repeat(file.getLineAndColumnAtPos(node.getStart()).column - 1);
};

/**
 * Adds `text` last in `parent`'s `items`: on its own line, indented as the one before, if they are on their own lines;
 * keeping a trailing comma. Inserted as text: ts-morph's own edits would lay the rest out again.
 */
const appendItem = (parent: Node, items: Node[], text: string, multiline: boolean) => {
  const file = parent.getSourceFile();
  const last = items.at(-1);
  if (!last) {
    file.insertText(parent.getStart() + 1, multiline ? `\n  ${text},\n` : ` ${text} `);
    return;
  }
  const after = file.getFullText().slice(last.getEnd()).match(/^\s*,/);
  const at = after ? last.getEnd() + after[0].length : last.getEnd();
  if (multiline || lineOf(parent) !== lineOf(last)) {
    const indent = indentOf(last);
    file.insertText(at, after ? `\n${indent}${text},` : `,\n${indent}${text}`);
    return;
  }
  file.insertText(at, after ? ` ${text},` : `, ${text}`);
};

/** Adds the property `text` (`key: value`) last in `object`, laid out as its others. */
export const addProperty = (object: ObjectLiteralExpression, text: string) => {
  appendItem(object, object.getProperties(), text, false);
};

/** Adds the element `text` last in `array`, laid out as its others; on its own line if it is the first. */
export const addElement = (array: ArrayLiteralExpression, text: string) => {
  appendItem(array, array.getElements(), text, true);
};

/** Adds `name` last in the destructuring `pattern` (`{ list }` → `{ list, single }`), laid out as its others. */
export const addBindingElement = (pattern: ObjectBindingPattern, name: string) => {
  appendItem(pattern, pattern.getElements(), name, false);
};
