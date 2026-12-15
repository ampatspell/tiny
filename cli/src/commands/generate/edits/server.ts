// The app's `src/tiny/server.ts`: a hook the backend calls added to it, as a template exports it. Parsed
// with sv-utils; edited as text, so the app's file keeps its formatting.
import { SERVER_FILE } from '../../../paths.js';
import type { Workspace } from '../workspace.js';
import { findNode, importsOf } from './ast.js';
import { addAfterImports, applyEdits, importEdits, parseSource, span, type Source } from './source.js';

/** Whether `source` declares `name`, or exports something as it. */
const hasExport = (source: Source, name: string) => {
  const found = findNode(source.ast, (node): node is typeof node => {
    if (node.type === 'VariableDeclarator' || node.type === 'FunctionDeclaration') {
      return node.id?.type === 'Identifier' && node.id.name === name;
    }
    return node.type === 'ExportSpecifier' && node.exported.type === 'Identifier' && node.exported.name === name;
  });
  return found !== undefined;
};

/**
 * Adds `template`'s hook `name`, all it has after its imports, to the app's `src/tiny/server.ts`, below its imports,
 * and those it needs. Without the file, `template` itself. Kept if the app's has the hook.
 */
export const addHook = (workspace: Workspace, template: string, name: string) => {
  const parsed = parseSource(template);
  const last = importsOf(parsed.ast).at(-1);
  const hook = template.slice(last ? span(parsed, last).end : 0).trim();
  const edit = (content: string) => {
    if (content.trim() === '') {
      return template;
    }
    const source = parseSource(content);
    if (hasExport(source, name)) {
      return false;
    }
    return addAfterImports(parseSource(applyEdits(content, importEdits(source, parsed))), hook);
  };
  workspace.file(SERVER_FILE, edit, { note: `: exports ${name}`, kept: `: it has ${name}` });
};
