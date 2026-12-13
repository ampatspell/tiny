// `generate.json`: the resources `tiny generate` makes from the playground's, renamed.
import { log } from '@clack/prompts';
import * as v from 'valibot';
import { loadFile, REPOSITORY } from '../scaffolds/github.js';
import type { Template } from './resource.js';

/** Where the generators are listed, in the playground. */
export const GENERATORS_FILE = 'src/generate.json';

/** A generator, as `generate.json` lists it: its template, by the name it's listed under, and its command's help. */
export type Generator = Omit<Template, 'name'> & {
  /** Shown next to it in the menu and in `--help`. */
  hint: string;
  /** What it adds, for `tiny generate <name> --help`: lines, before the files it writes. */
  description?: string[];
};

const NonEmptySchema = v.pipe(v.string(), v.nonEmpty());

const GeneratorSchema = v.object({
  hint: NonEmptySchema,
  description: v.optional(v.array(v.string())),
  kind: v.picklist(['single', 'list']),
  migration: v.pipe(v.string(), v.regex(/^\d{14}$/)),
  placeholder: NonEmptySchema,
  icon: NonEmptySchema,
  files: v.optional(v.array(NonEmptySchema)),
  routes: v.optional(v.array(NonEmptySchema)),
  thumbnails: v.optional(v.array(NonEmptySchema)),
}) satisfies v.GenericSchema<unknown, Generator>;

/**
 * Loads `generate.json` from GitHub. Each generator is validated on its own: one this CLI can't read, such as one
 * of a kind a later CLI added, is skipped with a warning, and the others are kept.
 */
export const loadGenerators = async () => {
  const json: unknown = JSON.parse(await loadFile(GENERATORS_FILE));
  if (typeof json !== 'object' || json === null || Array.isArray(json)) {
    throw new Error(`${GENERATORS_FILE} in ${REPOSITORY} isn't an object of generators by name`);
  }
  const generators: Record<string, Generator> = {};
  for (const [name, entry] of Object.entries(json)) {
    const result = v.safeParse(GeneratorSchema, entry);
    if (result.success) {
      generators[name] = result.output;
    } else {
      log.warn(`Skipped ${name} in ${GENERATORS_FILE}, which this CLI can't read:\n${v.summarize(result.issues)}`);
    }
  }
  return generators;
};
