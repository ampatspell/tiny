// A resource made from one of the CLI's templates: its files, its migration timestamped now, and its entry in the
// app's `resources.ts`, from the template's own. A fixed one (`message`) is named as its template; a renamed one
// (`list`) is named as given or asked for, `__name__` in its template replaced by the name.
import { readAppFile, hasAppFile } from '../../../files.js';
import { findMigration } from '../../../migrations.js';
import { MIGRATIONS_DIR, RESOURCES_FILE } from '../../../paths.js';
import { run, text } from '../../../utils.js';
import { addDefined, isDefined, type Define } from '../edits/define.js';
import { checkThumbnails } from '../edits/thumbnails.js';
import { isIdentifier, type Generator } from '../generator.js';
import { isMigration, readTemplate, templateFiles } from '../templates.js';

/** What the app's `resources.ts` defines. */
const RESOURCES: Define = { name: 'defineResources', file: RESOURCES_FILE };

/** A resource's template's own file: its entry in `resources.ts`, and what that imports. */
const REGISTRATION = 'resources.ts';

/** A resource generator's options. */
export type ResourceOptions = {
  /** Shown next to it in the menu and in `--help`. */
  hint: string;
  /** What it adds, for its `--help`: lines, before the files it writes. */
  about: string[];
  /** The name to suggest when asking for one: given, the resource is renamed, and asks for a name. */
  placeholder?: string;
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails?: string[];
};

/** The template's files as its `--help` lists them: a renamed one's `<name>`, a migration's `<timestamp>`. */
const listFiles = (template: string, renamed: boolean) => {
  return templateFiles(template, renamed ? '<name>' : undefined).map((file) => {
    if (isMigration(file)) {
      return `${MIGRATIONS_DIR}/<timestamp>_${file.path.slice(MIGRATIONS_DIR.length + 1)}, timestamped now`;
    }
    return file.path;
  });
};

/** A resource generator's `--help`. */
const describe = (template: string, { about, placeholder, thumbnails = [] }: ResourceOptions) => {
  const renamed = placeholder !== undefined;
  const files = listFiles(template, renamed);
  const named = renamed ? [`Named as given or asked for: lower case letters and digits, such as ${placeholder}.`] : [];
  // At the template's own indentation, so `text` leaves the lines' indentation as they are
  const list = files.map((file) => `  ${file}`).join('\n');
  const writes = files.length > 0 ? `\n\n${list}` : '';
  const migrates = run(() => {
    if (files.some((file) => file.startsWith(MIGRATIONS_DIR))) {
      return ", then migrates and writes the app's tables' types (as `tiny types`)";
    }
    return '';
  });
  const uses =
    thumbnails.length > 0 ? [`Warns if the app lacks the thumbnails it uses: ${thumbnails.join(', ')}.`] : [];
  return text`
    ${[...about, ...named].join('\n')}${writes}

    Registers it in ${RESOURCES_FILE}${migrates}.
    ${uses.join('\n')}
  `.trim();
};

/**
 * Throws if the app already has the resource `name`, made from `template`: registered, one of its files, or its
 * migration.
 */
const checkFree = (root: string, template: string, name: string) => {
  const resources = readAppFile(root, RESOURCES_FILE);
  if (resources !== undefined && isDefined(resources, RESOURCES, name)) {
    throw new Error(`${RESOURCES_FILE} already registers ${name}`);
  }
  for (const file of templateFiles(template, name)) {
    if (isMigration(file)) {
      const existing = findMigration(root, file.path.slice(MIGRATIONS_DIR.length + 1, -'.ts'.length));
      if (existing) {
        throw new Error(`${existing} already creates the ${name} table`);
      }
    } else if (hasAppFile(root, file.path)) {
      throw new Error(`${file.path} already exists`);
    }
  }
};

/**
 * `tiny generate <template> [name]`: adds the resource `template` to the app, or, renamed, one named as given or asked
 * for. Copies its files, its migrations timestamped now (asking before it overwrites a file of a fixed one's; a renamed
 * one's must all be new), and registers it in `src/tiny/resources.ts`; warns of the thumbnails it uses that the app
 * lacks.
 */
export const resource = (template: string, options: ResourceOptions): Generator => {
  const { hint, placeholder, thumbnails } = options;
  return {
    hint,
    description: describe(template, options),
    name: run(() => {
      if (placeholder === undefined) {
        return undefined;
      }
      const validate = (name: string) => {
        if (!isIdentifier(name)) {
          return `${name} can't name a resource: lower case letters and digits, starting with a letter`;
        }
        return undefined;
      };
      return { label: 'name', placeholder, validate };
    }),
    run: async ({ workspace, name }) => {
      const key = name ?? template;
      if (name !== undefined) {
        checkFree(workspace.root, template, name);
      }
      await workspace.copy(template, name);
      const registration = readTemplate(template, REGISTRATION, name);
      workspace.file(RESOURCES_FILE, addDefined(RESOURCES, registration, key), {
        note: `: registers ${key}`,
        kept: `: it registers ${key}`,
      });
      checkThumbnails(workspace.root, thumbnails);
    },
  };
};
