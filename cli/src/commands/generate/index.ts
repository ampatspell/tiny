import { MIGRATIONS_DIR, RESOURCES_FILE, TINY_DIR } from '../../paths.js';
import { run, text } from '../../utils.js';
import type { Command, Group } from '../index.js';
import { email } from './email.js';
import { migration } from './migration.js';
import { generateResource } from './resource.js';
import { loadGenerators, type Generator } from './schema.js';

/** What `tiny generate` adds without loading `generate.json`: first in the menu. */
const commands: Record<string, Command> = {
  migration: {
    hint: 'add a migration',
    args: '[description]',
    description:
      'Adds src/tiny/migrations/<timestamp>_<description>.ts. Asks for the description if not given.\n' +
      'Its `up` throws until written, so an empty migration is never recorded as run.',
    run: migration,
  },
  email: {
    hint: 'add an email',
    args: '[name]',
    description:
      "Adds src/tiny/emails/<name>.svelte, in the emails' layout, and defines it in src/tiny/emails.ts, with a\n" +
      'sample. Asks for the name (a-z, 0-9) if not given.',
    run: email,
  },
};

/** The help of the generator `name`: what it is, from `generate.json`, then the files it writes and what it runs. */
const describe = (name: string, { description = [], files = [], routes = [], thumbnails = [] }: Generator) => {
  const own = [`${name}.remote.ts`, `${name}.svelte.ts`, 'page.svelte', ...files].map((file) => {
    return file.replaceAll(name, '<name>');
  });
  const written = [
    `${MIGRATIONS_DIR}/<timestamp>_create_<name>.ts, timestamped now`,
    `${TINY_DIR}/resources/<name>/: ${own.join(', ')}`,
    ...routes.map((route) => route.replaceAll(name, '<name>')),
  ];
  // Each on a line of its own, or nothing
  const about = description.length > 0 ? `\n\n${description.join('\n')}` : '';
  const warning = run(() => {
    if (thumbnails.length > 0) {
      return `\nWarns if the app lacks the thumbnails it uses: ${thumbnails.join(', ')}.`;
    }
    return '';
  });
  // At the template's own indentation, so `text` leaves the lines' indentation as it is
  const list = written.map((each) => `  ${each}`).join('\n');
  // `text` keeps a template's escapes as written: its backticks are values
  const source = `\`${name}\``;
  const types = '`tiny types`';
  return text`
    Adds a resource named <name> (a-z, 0-9; asked for if not given), made from the playground's ${source},
    each ${source} in its files replaced by <name>.${about}

    ${list}

    Registers it in ${RESOURCES_FILE}, then migrates and writes the app's tables' types (as ${types}).${warning}
  `;
};

/** The generators in `generate.json` on GitHub, as commands, in its order. */
const load = async () => {
  const generators = await loadGenerators();
  return Object.fromEntries(
    Object.entries(generators).map(([name, generator]): [string, Command] => {
      return [
        name,
        {
          hint: generator.hint,
          args: '[name]',
          description: describe(name, generator),
          run: generateResource({ ...generator, name }),
        },
      ];
    }),
  );
};

/** `tiny generate <command>`: adds a migration, an email or a resource to the app. */
export const generate: Group = {
  hint: 'add a migration, an email or a resource',
  description:
    'Adds a migration, an email or a resource to the app. Without a command, pick one from a menu.\n' +
    `The resources are listed in the playground's generate.json, loaded from GitHub.`,
  commands,
  load,
};
