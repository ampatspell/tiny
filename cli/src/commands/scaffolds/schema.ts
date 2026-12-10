// `scaffold.json`: the sections an app can scaffold.
import * as v from 'valibot';
import { loadFile, REPOSITORY } from './github.js';

/** Where the scaffolds are listed, in the playground. */
export const SCAFFOLDS_FILE = 'scaffold.json';

const PathsSchema = v.array(v.pipe(v.string(), v.nonEmpty()));

/** Its files, by what they are, relative to the app. */
const FilesSchema = v.object({
  migrations: v.optional(PathsSchema, []),
  resource: v.optional(PathsSchema, []),
  lib: v.optional(PathsSchema, []),
  routes: v.optional(PathsSchema, []),
});

/** What it is, for people. */
const LabelSchema = v.pipe(v.string(), v.nonEmpty());

/** A resource: its files, registered in `src/tiny/resources.ts`. */
const ResourceScaffoldSchema = v.object({
  label: LabelSchema,
  /** The resource's kind. */
  kind: v.picklist(['single', 'list']),
  files: FilesSchema,
  /** What it adds to `src/tiny/resources.ts`. */
  register: v.object({
    icon: v.pipe(v.string(), v.nonEmpty()),
  }),
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: v.optional(v.array(v.string()), []),
});

/** Only files, such as the root layout: nothing to register. */
const FilesScaffoldSchema = v.object({
  label: LabelSchema,
  kind: v.literal('files'),
  files: FilesSchema,
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: v.optional(v.array(v.string()), []),
});

/** One section an app can scaffold, as `scaffold.json` lists it. */
const ScaffoldSchema = v.variant('kind', [ResourceScaffoldSchema, FilesScaffoldSchema]);

/** `scaffold.json`: the scaffolds by name. */
const ScaffoldsSchema = v.record(v.string(), ScaffoldSchema);

export type Scaffold = v.InferOutput<typeof ScaffoldSchema>;
export type ResourceScaffold = v.InferOutput<typeof ResourceScaffoldSchema>;
export type Scaffolds = v.InferOutput<typeof ScaffoldsSchema>;

/** Loads `scaffold.json` from GitHub, and validates it. */
export const loadScaffolds = async (): Promise<Scaffolds> => {
  const result = v.safeParse(ScaffoldsSchema, JSON.parse(await loadFile(SCAFFOLDS_FILE)));
  if (!result.success) {
    throw new Error(`${SCAFFOLDS_FILE} in ${REPOSITORY} isn't valid:\n${v.summarize(result.issues)}`);
  }
  return result.output;
};
