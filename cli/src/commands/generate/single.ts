import { outro, spinner, text } from '@clack/prompts';
import { hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { findMigration, migrationFile } from '../../migrations.js';
import { MIGRATIONS_DIR, RESOURCES_FILE, TINY_DIR } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { generate } from '../scaffolds/generators/index.js';
import { loadFile, REPOSITORY } from '../scaffolds/github.js';
import { addRegistration, createResources, extractRegistration, isRegistered } from '../scaffolds/register.js';

/** The playground's resource the new one is made from, renamed: its name, as it is in its files. */
const TEMPLATE = 'single';
/** The template's migration, which creates its table. */
const MIGRATION = `${MIGRATIONS_DIR}/20261211211701_create_${TEMPLATE}.ts`;
/** The template's files, in its folder. */
const FILES = [`${TEMPLATE}.remote.ts`, `${TEMPLATE}.svelte.ts`, 'page.svelte'];
/** The icon the template is registered with. */
const ICON = '@ampatspell/tiny/icons/lucide--cat.svelte';

/** `word` with its first letter upper case. */
const capitalize = (word: string) => {
  return `${word[0].toUpperCase()}${word.slice(1)}`;
};

/** `text`, a template file or path, with each `single` (and `Single`) replaced by `name` (and `Name`). */
const rename = (text: string, name: string) => {
  return text.replaceAll(TEMPLATE, name).replaceAll(capitalize(TEMPLATE), capitalize(name));
};

/** The folder a resource's files are in. */
const resourceDirectory = (name: string) => {
  return `${TINY_DIR}/resources/${name}`;
};

/** The template's files, loaded from the playground in tiny's repository on GitHub. */
const loadTemplate = async () => {
  const progress = spinner();
  progress.start(`Loading the ${TEMPLATE} template from ${REPOSITORY}`);
  try {
    const directory = resourceDirectory(TEMPLATE);
    const [migration, resources, ...files] = await Promise.all([
      loadFile(MIGRATION),
      loadFile(RESOURCES_FILE),
      ...FILES.map((file) => loadFile(`${directory}/${file}`)),
    ]);
    progress.stop(`Loaded the ${TEMPLATE} template from ${REPOSITORY}`);
    return {
      migration,
      resources,
      files: FILES.map((file, index) => ({ file, content: files[index] })),
    };
  } catch (error) {
    progress.error('Failed');
    throw error;
  }
};

/** The migration that creates the resource `name`'s table. */
const createMigration = (name: string) => {
  return `create_${name}`;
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
 * Registers the resource `name` in the app's `resources.ts`, as the playground registers the template: renamed, but
 * for the `single(…)` it's registered with.
 */
const register = (root: string, template: string, name: string) => {
  const { kind, imports, entry } = extractRegistration(template, TEMPLATE, {
    kind: 'single',
    register: { icon: ICON },
  });
  const registration = {
    kind,
    imports: imports.map((each) => rename(each, name)),
    entry: `${TEMPLATE}${rename(entry.slice(TEMPLATE.length), name)}`,
  };
  const current = readAppFile(root, RESOURCES_FILE);
  const content = current === undefined ? createResources(registration) : addRegistration(current, registration);
  writeAppFile(root, RESOURCES_FILE, content, { note: `: registers ${name}` });
};

/**
 * Adds a single resource to the app, named after `tiny generate single <name>` or asked for: the playground's `single`,
 * renamed. Its migration, timestamped now, its files in `src/tiny/resources/<name>`, and its registration in
 * `src/tiny/resources.ts`; then migrates and writes the app's tables' types (as `tiny types`).
 */
export const single = async (args: string[]) => {
  let name = args.join(' ').trim();
  if (!name && process.stdin.isTTY) {
    name = orExit(await text({ message: 'Name', placeholder: 'about' }));
  }
  if (!name) {
    throw new Error('A name is required: tiny generate single <name>');
  }
  if (!/^[a-z][a-z0-9]*$/.test(name)) {
    throw new Error(`${name} can't name a resource: lower case letters and digits, starting with a letter`);
  }
  const root = process.cwd();
  checkFree(root, name);

  const template = await loadTemplate();

  const migration = migrationFile(createMigration(name));
  writeAppFile(root, migration, rename(template.migration, name));

  const directory = resourceDirectory(name);
  for (const { file, content } of template.files) {
    writeAppFile(root, `${directory}/${rename(file, name)}`, rename(content, name));
  }

  register(root, template.resources, name);

  // The app loaded now: with the migration just added
  await generate(root, 'types');
  outro(`Generated ${name}`);
};
