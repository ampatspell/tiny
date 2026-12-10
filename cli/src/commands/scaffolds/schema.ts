// `scaffold.json`: the sections an app can scaffold.
import * as v from 'valibot';
import { loadFile, REPOSITORY } from './github.js';

/** Where the scaffolds are listed, in the playground. */
export const SCAFFOLDS_FILE = 'scaffold.json';

const PathsSchema = v.array(v.pipe(v.string(), v.nonEmpty()));

/** One section an app can scaffold, as `scaffold.json` lists it. */
const ScaffoldSchema = v.object({
  /** What it is, for people. */
  label: v.pipe(v.string(), v.nonEmpty()),
  /** The resource's kind. */
  kind: v.picklist(['single', 'list']),
  /** Its files, by what they are, relative to the app. */
  files: v.object({
    migrations: PathsSchema,
    resource: PathsSchema,
    routes: PathsSchema,
  }),
  /** What it adds to `src/tiny/resources.ts`. */
  register: v.object({
    icon: v.pipe(v.string(), v.nonEmpty()),
  }),
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: v.array(v.string()),
});

/** `scaffold.json`: the scaffolds by name. */
const ScaffoldsSchema = v.record(v.string(), ScaffoldSchema);

export type Scaffold = v.InferOutput<typeof ScaffoldSchema>;
export type Scaffolds = v.InferOutput<typeof ScaffoldsSchema>;

/** Loads `scaffold.json` from GitHub, and validates it. */
export const loadScaffolds = async (): Promise<Scaffolds> => {
  const result = v.safeParse(ScaffoldsSchema, JSON.parse(await loadFile(SCAFFOLDS_FILE)));
  if (!result.success) {
    throw new Error(`${SCAFFOLDS_FILE} in ${REPOSITORY} isn't valid:\n${v.summarize(result.issues)}`);
  }
  return result.output;
};
