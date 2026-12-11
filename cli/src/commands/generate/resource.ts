import { outro, spinner, text } from '@clack/prompts';
import { hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { findMigration, migrationFile } from '../../migrations.js';
import { MIGRATIONS_DIR, RESOURCES_FILE, TINY_DIR } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { generate } from '../scaffolds/generators/index.js';
import { loadFile, REPOSITORY } from '../scaffolds/github.js';
import { addRegistration, createResources, extractRegistration, isRegistered } from '../scaffolds/register.js';

/** A playground resource a new one is made from, renamed: the template. */
export type Template = {
  /** Its kind, which is also its name in the playground, as it is in its files: `single` or `list`. */
  kind: 'single' | 'list';
  /** Its migration's timestamp: the migration that creates its table, `<timestamp>_create_<kind>.ts`. */
  migration: string;
  /** A name to suggest when asking for one. */
  placeholder: string;
};

/** The icon the templates are registered with. */
const ICON = '@ampatspell/tiny/icons/lucide--cat.svelte';

/** `word` with its first letter upper case. */
const capitalize = (word: string) => {
  return `${word[0].toUpperCase()}${word.slice(1)}`;
};

/** `text`, a template's file or path, with each `kind` (and `Kind`) replaced by `name` (and `Name`). */
const rename = (text: string, kind: string, name: string) => {
  return text.replaceAll(kind, name).replaceAll(capitalize(kind), capitalize(name));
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
const loadTemplate = async ({ kind, migration }: Template) => {
  const progress = spinner();
  progress.start(`Loading the ${kind} template from ${REPOSITORY}`);
  try {
    const directory = resourceDirectory(kind);
    const names = [`${kind}.remote.ts`, `${kind}.svelte.ts`, 'page.svelte'];
    const [migrationSource, resources, ...files] = await Promise.all([
      loadFile(`${MIGRATIONS_DIR}/${migration}_${createMigration(kind)}.ts`),
      loadFile(RESOURCES_FILE),
      ...names.map((file) => loadFile(`${directory}/${file}`)),
    ]);
    progress.stop(`Loaded the ${kind} template from ${REPOSITORY}`);
    return {
      migration: migrationSource,
      resources,
      files: names.map((file, index) => ({ file, content: files[index] })),
    };
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
};

/** Throws if the app already has the resource `name`: registered, its folder, or its table's migration. */
const checkFree = (root: string, name: string) => {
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
};

/**
 * Registers the resource `name` in the app's `resources.ts`, as the playground registers the template `kind`. Its
 * entry is renamed only in its name (`'kind'`) and in what it imports (`Kind…`): `single(…)` and `list(…)`, and the
 * `list` option, stay.
 */
const register = (root: string, source: string, kind: Template['kind'], name: string) => {
  const { imports, entry } = extractRegistration(source, kind, { kind, register: { icon: ICON } });
  const registration = {
    kind,
    imports: imports.map((each) => rename(each, kind, name)),
    entry: entry.replaceAll(`'${kind}'`, `'${name}'`).replaceAll(capitalize(kind), capitalize(name)),
  };
  const current = readAppFile(root, RESOURCES_FILE);
  const content = current === undefined ? createResources(registration) : addRegistration(current, registration);
  writeAppFile(root, RESOURCES_FILE, content, { note: `: registers ${name}` });
};

/**
 * `tiny generate <kind> <name>`: adds a resource to the app, named as given or asked for, made from the playground's
 * `template` renamed. Its migration, timestamped now, its files in `src/tiny/resources/<name>`, and its registration in
 * `src/tiny/resources.ts`; then migrates and writes the app's tables' types (as `tiny types`).
 */
export const generateResource = (template: Template) => {
  const { kind, placeholder } = template;
  return async (args: string[]) => {
    let name = args.join(' ').trim();
    if (!name && process.stdin.isTTY) {
      name = orExit(await text({ message: 'Name', placeholder }));
    }
    if (!name) {
      throw new Error(`A name is required: tiny generate ${kind} <name>`);
    }
    if (!/^[a-z][a-z0-9]*$/.test(name)) {
      throw new Error(`${name} can't name a resource: lower case letters and digits, starting with a letter`);
    }
    const root = process.cwd();
    checkFree(root, name);

    const loaded = await loadTemplate(template);

    writeAppFile(root, migrationFile(createMigration(name)), rename(loaded.migration, kind, name));

    const directory = resourceDirectory(name);
    for (const { file, content } of loaded.files) {
      writeAppFile(root, `${directory}/${rename(file, kind, name)}`, rename(content, kind, name));
    }

    register(root, loaded.resources, kind, name);

    // The app loaded now: with the migration just added
    await generate(root, 'types');
    outro(`Generated ${name}`);
  };
};
