import { log } from '@clack/prompts';
import { readPackage } from '../../../files.js';
import { configureVite } from '../edits/vite.js';
import { addAgents } from '../edits/agents.js';
import { ignoreData } from '../edits/gitignore.js';
import { addTinyImport, installDependencies } from '../edits/package.js';
import { writeTypes, type Generator } from '../generator.js';

/** The template the README, layout and `src/tiny`'s files are copied from, and the section of `AGENTS.md`. */
const TEMPLATE = 'bootstrap';

/** `tiny generate bootstrap`: tiny's defaults, in an app made with `sv create`. Safe to rerun. */
export const bootstrap: Generator = {
  hint: "tiny's defaults: the Vite config, src/tiny's files, the layout, the README and AGENTS.md; then the types",
  description: [
    "Adds tiny's defaults to the app, those it doesn't have yet, in order:",
    '',
    '  dependencies  @sveltejs/adapter-node (in place of @sveltejs/adapter-auto) and sass-embedded as dev',
    '                dependencies, installed with npm;',
    "                the install scripts npm would warn of, denied in package.json's allowScripts",
    '  vite          tiny() in the Vite config, with the SvelteKit options and adapter the backend needs',
    '  imports       the #tiny/* import of src/tiny in package.json',
    "  gitignore     the app's data (.tiny) in .gitignore",
    '  files         src/tiny: thumbnails.ts, roles.ts, events.ts, validate.ts, server.ts, tiny.d.ts, jobs.ts,',
    '                emails.ts and the emails, markdown.ts and its Goose;',
    '                the root layout, global.scss and markdown.scss; README.md, named after the app (asks before',
    '                overwriting one)',
    '  agents        AGENTS.md, a section about tiny for coding agents, and CLAUDE.md, which imports it',
    "  types         runs the migrations, and writes the app's tables' types",
  ].join('\n'),
  overwrites: true,
  run: async ({ workspace }) => {
    await installDependencies(workspace);
    configureVite(workspace);
    addTinyImport(workspace);
    ignoreData(workspace);
    const { name } = readPackage(workspace.root);
    if (typeof name !== 'string' || name === '') {
      log.warn("The app's package.json has no name: replace __name__ in README.md by hand");
    }
    await workspace.copy(TEMPLATE, typeof name === 'string' && name !== '' ? name : undefined);
    addAgents(workspace, TEMPLATE);
    await writeTypes(workspace.root);
  },
};
