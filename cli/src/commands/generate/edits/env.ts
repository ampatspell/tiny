// The app's `src/env.ts`: variables added to its `defineEnvVars({ … })`, as a template's `env.ts` defines them.
// Parsed with sv-utils; edited as text, so the app's file keeps its formatting.
import { log } from '@clack/prompts';
import type { AstTypes } from '@sveltejs/sv-utils';
import { ENV_FILE } from '../../../paths.js';
import type { Workspace } from '../workspace.js';
import { findCall, findNode, keyOf } from './ast.js';
import { addAfterImports, appendItem, applyEdits, parseSource, textOf, type Source } from './source.js';

const DEFINE = 'defineEnvVars';
/** The schema a template's variables have, declared above them: added with them if the app has none. */
const SCHEMA = 'optional';

/** `defineEnvVars({ … })`'s object in `source`, if it's called with one. */
const findVariables = (source: Source) => {
  const [variables] = findCall(source.ast, DEFINE)?.arguments ?? [];
  return variables?.type === 'ObjectExpression' ? variables : undefined;
};

/** The declaration of `optional` in `source`, if it has one. */
const findSchema = (source: Source) => {
  return findNode(source.ast, (node): node is AstTypes.VariableDeclaration => {
    return (
      node.type === 'VariableDeclaration' &&
      node.declarations.some(({ id }) => {
        return id.type === 'Identifier' && id.name === SCHEMA;
      })
    );
  });
};

/**
 * Adds `template`'s variables to the app's `src/env.ts`, last, those it doesn't define, and the schema they have if it
 * doesn't declare it. Without the file, `template` itself. Warns if it can't find where to add them.
 */
export const addVariables = (workspace: Workspace, template: string) => {
  const parsed = parseSource(template);
  const added = findVariables(parsed)?.properties ?? [];
  const names = added.map(keyOf).join(', ');
  const schema = findSchema(parsed);
  const edit = (content: string) => {
    if (content.trim() === '') {
      return template;
    }
    if (!findVariables(parseSource(content))) {
      log.warn(`Couldn't find \`${DEFINE}({ … })\` in ${ENV_FILE}: define ${names} in it`);
      return false;
    }
    let text = content;
    for (const node of added) {
      const source = parseSource(text);
      const variables = findVariables(source)!;
      if (!variables.properties.some((property) => keyOf(property) === keyOf(node))) {
        text = applyEdits(text, [
          appendItem(source, variables, variables.properties, { template: parsed, node }, true),
        ]);
      }
    }
    if (text === content || !schema || findSchema(parseSource(text))) {
      return text;
    }
    return addAfterImports(parseSource(text), textOf(parsed, schema));
  };
  workspace.file(ENV_FILE, edit, { note: `: defines ${names}` });
};
