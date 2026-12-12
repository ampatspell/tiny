import { outro, spinner, text } from '@clack/prompts';
import { hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { findMigration, migrationFile } from '../../migrations.js';
import { MIGRATIONS_DIR, RESOURCES_FILE, TINY_DIR } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { checkThumbnails } from '../scaffolds/apply.js';
import { generate } from '../scaffolds/generators/index.js';
import { loadFile, REPOSITORY } from '../scaffolds/github.js';
import { addRegistration, createResources, extractRegistration, isRegistered } from '../scaffolds/register.js';

/** A playground resource a new one is made from, renamed: the template. */
export type Template = {
  /** Its name in the playground, as it is in its files: `single`, `list` or `daily`. */
  name: string;
  /** What `defineResources` hands it: `single` or `list`. */
  kind: 'single' | 'list';
  /** Its migration's timestamp: the migration that creates its table, `<timestamp>_create_<name>.ts`. */
  migration: string;
  /** A name to suggest when asking for one. */
  placeholder: string;
  /** The icon it's registered with, as `resources.ts` imports it. */
  icon: string;
  /** Its files besides `<name>.remote.ts`, `<name>.svelte.ts` and `page.svelte`, in its folder. */
  files?: string[];
  /** Its frontend's files, such as `src/routes/<name>/+page.svelte`: renamed as its own. */
  routes?: string[];
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails?: string[];
};

/** `word` with its first letter upper case. */
const capitalize = (word: string) => {
  return `${word[0].toUpperCase()}${word.slice(1)}`;
};

/** `text`, a template's file or path, with each `from` (and `From`) replaced by `to` (and `To`). */
const rename = (text: string, from: string, to: string) => {
  return text.replaceAll(from, to).replaceAll(capitalize(from), capitalize(to));
};

/** The folder a resource's files are in. */
const resourceDirectory = (name: string) => {
  return `${TINY_DIR}/resources/${name}`;
};

/** The migration that creates the resource `name`'s table. */
const createMigration = (name: string) => {
  return `create_${name}`;
};

/** The template's files, loaded from the playground in tiny's repository on GitHub. */
const loadTemplate = async ({ name, migration, files = [], routes = [] }: Template) => {
  const progress = spinner();
  progress.start(`Loading the ${name} template from ${REPOSITORY}`);
  try {
    const directory = resourceDirectory(name);
    const paths = [
      ...[`${name}.remote.ts`, `${name}.svelte.ts`, 'page.svelte', ...files].map((file) => `${directory}/${file}`),
      ...routes,
    ];
    const [migrationSource, resources, ...contents] = await Promise.all([
      loadFile(`${MIGRATIONS_DIR}/${migration}_${createMigration(name)}.ts`),
      loadFile(RESOURCES_FILE),
      ...paths.map((file) => loadFile(file)),
    ]);
    progress.stop(`Loaded the ${name} template from ${REPOSITORY}`);
    return {
      migration: migrationSource,
      resources,
      files: paths.map((file, index) => ({ file, content: contents[index] })),
    };
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
};

/**
 * Throws if the app already has the resource `name`: registered, its folder, its table's migration, or one of the
 * template's routes, renamed.
 */
const checkFree = (root: string, name: string, template: Template) => {
  const resources = readAppFile(root, RESOURCES_FILE);
  if (resources !== undefined && isRegistered(resources, name)) {
    throw new Error(`${RESOURCES_FILE} already registers ${name}`);
  }
  const directory = resourceDirectory(name);
  if (hasAppFile(root, directory)) {
    throw new Error(`${directory} already exists`);
  }
  const migration = findMigration(root, createMigration(name));
  if (migration) {
    throw new Error(`${migration} already creates the ${name} table`);
  }
  for (const route of template.routes ?? []) {
    const file = rename(route, template.name, name);
    if (hasAppFile(root, file)) {
      throw new Error(`${file} already exists`);
    }
  }
};

/**
 * Registers the resource `name` in the app's `resources.ts`, as the playground registers the template. Its entry is
 * renamed only in its name (`'template'`), its route (`'/template'`) and in what it imports (`Template…`):
 * `single(…)` and `list(…)`, and the `list` option, stay.
 */
const register = (root: string, source: string, template: Template, name: string) => {
  const { kind, icon } = template;
  const from = template.name;
  const { imports, entry } = extractRegistration(source, from, { kind, register: { icon } });
  const registration = {
    kind,
    imports: imports.map((each) => rename(each, from, name)),
    entry: entry
      .replaceAll(`'${from}'`, `'${name}'`)
      .replaceAll(`'/${from}'`, `'/${name}'`)
      .replaceAll(capitalize(from), capitalize(name)),
  };
  const current = readAppFile(root, RESOURCES_FILE);
  const content = current === undefined ? createResources(registration) : addRegistration(current, registration);
  writeAppFile(root, RESOURCES_FILE, content, { note: `: registers ${name}` });
};

/**
 * `tiny generate <template> <name>`: adds a resource to the app, named as given or asked for, made from the
 * playground's `template` renamed. Its migration, timestamped now, its files in `src/tiny/resources/<name>`, its
 * routes, and its registration in `src/tiny/resources.ts`; then migrates and writes the app's tables' types (as
 * `tiny types`), and warns of the thumbnails it uses that the app lacks.
 */
export const generateResource = (template: Template) => {
  const { name: from, placeholder } = template;
  return async (args: string[]) => {
    let name = args.join(' ').trim();
    if (!name && process.stdin.isTTY) {
      name = orExit(await text({ message: 'Name', placeholder }));
    }
    if (!name) {
      throw new Error(`A name is required: tiny generate ${from} <name>`);
    }
    if (!/^[a-z][a-z0-9]*$/.test(name)) {
      throw new Error(`${name} can't name a resource: lower case letters and digits, starting with a letter`);
    }
    const root = process.cwd();
    checkFree(root, name, template);

    const loaded = await loadTemplate(template);

    writeAppFile(root, migrationFile(createMigration(name)), rename(loaded.migration, from, name));

    for (const { file, content } of loaded.files) {
      writeAppFile(root, rename(file, from, name), rename(content, from, name));
    }

    register(root, loaded.resources, template, name);

    // The app loaded now: with the migration just added
    await generate(root, 'types');
    checkThumbnails(root, template.thumbnails);
    outro(`Generated ${name}`);
  };
};
