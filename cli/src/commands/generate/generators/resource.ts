// A resource made from one of the CLI's templates: its files, its migration timestamped now, and its entry in the
// app's `resources.ts`, from the template's own. A fixed one (`message`) is named as its template; a renamed one
// (`list`) is named as given or asked for, `__name__` in its template replaced by the name.
import { MIGRATIONS_DIR, RESOURCES_FILE } from '../../../paths.js';
import { run, text } from '../../../utils.js';
import { addEntry, checkFree, RESOURCES } from '../edits/define.js';
import { installPackages } from '../edits/package.js';
import { checkThumbnails } from '../edits/thumbnails.js';
import { isIdentifier, type Generator } from '../generator.js';
import { templateFiles, type TemplateFile } from '../templates.js';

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
  /** The packages its files import, which the app must depend on. */
  packages?: string[];
};

/** A template's file as its `--help` lists it: a migration with its `<timestamp>`. */
const listFile = ({ path, migration }: TemplateFile) => {
  return migration === undefined ? path : `${MIGRATIONS_DIR}/<timestamp>_${migration}.ts, timestamped now`;
};

/** A resource generator's `--help`. */
const describe = (template: string, { about, placeholder, thumbnails = [], packages = [] }: ResourceOptions) => {
  const renamed = placeholder !== undefined;
  const files = templateFiles(template, renamed ? '<name>' : undefined);
  const named = renamed ? [`Named as given or asked for: lower case letters and digits, such as ${placeholder}.`] : [];
  // At the template's own indentation, so `text` leaves the lines' indentation as they are
  const list = files.map((file) => `  ${listFile(file)}`).join('\n');
  const writes = files.length > 0 ? `\n\n${list}` : '';
  const migrates = run(() => {
    if (files.some(({ migration }) => migration !== undefined)) {
      return ", then migrates and writes the app's tables' types (as `tiny types`)";
    }
    return '';
  });
  const installs = packages.length > 0 ? [`Installs ${packages.join(', ')} with npm, unless the app has it.`] : [];
  const uses =
    thumbnails.length > 0 ? [`Warns if the app lacks the thumbnails it uses: ${thumbnails.join(', ')}.`] : [];
  return text`
    ${[...about, ...named].join('\n')}${writes}

    Registers it in ${RESOURCES_FILE}${migrates}.
    ${[...installs, ...uses].join('\n')}
  `.trim();
};

/**
 * `tiny generate <template> [name]`: adds the resource `template` to the app, or, renamed, one named as given or asked
 * for. Copies its files, its migrations timestamped now (asking before it overwrites a file of a fixed one's; a renamed
 * one's must all be new), and registers it in `src/tiny/resources.ts`; installs the packages it uses, and warns of the
 * thumbnails it uses, that the app lacks.
 */
export const resource = (template: string, options: ResourceOptions): Generator => {
  const { hint, placeholder, thumbnails, packages = [] } = options;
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
    // A renamed one's files must all be new
    overwrites: placeholder === undefined && templateFiles(template).length > 0,
    run: async ({ workspace, name }) => {
      if (name !== undefined) {
        checkFree(workspace.root, RESOURCES, template, name);
      }
      await installPackages(workspace.root, packages);
      await workspace.copy(template, name);
      addEntry(workspace, RESOURCES, template, name);
      checkThumbnails(workspace.root, thumbnails);
    },
  };
};
