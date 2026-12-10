// `scaffold.json`: the sections an app can scaffold.
import path from 'node:path';
import * as v from 'valibot';
import { MIGRATIONS_DIR } from '../../paths.js';
import { loadFile, REPOSITORY } from './github.js';

/** Where the scaffolds are listed, in the playground. */
export const SCAFFOLDS_FILE = 'scaffold.json';

/**
 * A file to copy: its path, the same in the playground and the app; or `from` the playground's `to` the app's, for one
 * the playground keeps elsewhere (its own README is another).
 */
export type FileEntry = string | { from: string; to: string };

/**
 * Its files, relative to the playground and the app. Those in `src/tiny/migrations` are migrations: timestamped now as
 * they're copied.
 */
export type Files = FileEntry[];

/** A resource: its files, registered in `src/tiny/resources.ts`. */
export interface ResourceScaffold {
  /** What it is, for people. */
  label: string;
  /** The resource's kind. */
  kind: 'single' | 'list';
  files: Files;
  /** What it adds to `src/tiny/resources.ts`. */
  register: { icon: string };
  /** The thumbnails it uses, which the app's `thumbnails.ts` must define. */
  thumbnails: string[];
}

/** Only files, copied from the playground: nothing to register. */
export interface FilesScaffold {
  label: string;
  kind: 'files';
  files: Files;
  thumbnails?: string[];
}

/** A file written or edited by the CLI itself, not copied: by the generator named. */
export interface GenerateScaffold {
  label: string;
  kind: 'generate';
  generator: string;
}

/** Other scaffolds, by name, applied in order. */
export interface CompoundScaffold {
  label: string;
  kind: 'compound';
  scaffolds: Record<string, Scaffold>;
}

/** One section an app can scaffold, as `scaffold.json` lists it. */
export type Scaffold = ResourceScaffold | FilesScaffold | GenerateScaffold | CompoundScaffold;

/** `scaffold.json`: the scaffolds by name. */
export type Scaffolds = Record<string, Scaffold>;

const LabelSchema = v.pipe(v.string(), v.nonEmpty());
const PathSchema = v.pipe(v.string(), v.nonEmpty());
const FileEntrySchema = v.union([PathSchema, v.object({ from: PathSchema, to: PathSchema })]);
const FilesSchema = v.array(FileEntrySchema);

const ResourceScaffoldSchema = v.object({
  label: LabelSchema,
  kind: v.picklist(['single', 'list']),
  files: FilesSchema,
  register: v.object({
    icon: v.pipe(v.string(), v.nonEmpty()),
  }),
  thumbnails: v.array(v.string()),
});

const FilesScaffoldSchema = v.object({
  label: LabelSchema,
  kind: v.literal('files'),
  files: FilesSchema,
  thumbnails: v.optional(v.array(v.string())),
});

const GenerateScaffoldSchema = v.object({
  label: LabelSchema,
  kind: v.literal('generate'),
  generator: v.pipe(v.string(), v.nonEmpty()),
});

const CompoundScaffoldSchema = v.object({
  label: LabelSchema,
  kind: v.literal('compound'),
  // Lazy: a compound scaffold's are scaffolds too
  scaffolds: v.lazy((): v.GenericSchema<Scaffolds> => {
    return ScaffoldsSchema;
  }),
});

const ScaffoldSchema: v.GenericSchema<Scaffold> = v.variant('kind', [
  ResourceScaffoldSchema,
  FilesScaffoldSchema,
  GenerateScaffoldSchema,
  CompoundScaffoldSchema,
]);

const ScaffoldsSchema: v.GenericSchema<Scaffolds> = v.record(v.string(), ScaffoldSchema);

/** Loads `scaffold.json` from GitHub, and validates it. */
export const loadScaffolds = async (): Promise<Scaffolds> => {
  const result = v.safeParse(ScaffoldsSchema, JSON.parse(await loadFile(SCAFFOLDS_FILE)));
  if (!result.success) {
    throw new Error(`${SCAFFOLDS_FILE} in ${REPOSITORY} isn't valid:\n${v.summarize(result.issues)}`);
  }
  return result.output;
};

/** `entry` as where it's copied from, in the playground, and to, in the app. */
export const fileEntry = (entry: FileEntry) => {
  return typeof entry === 'string' ? { from: entry, to: entry } : entry;
};

/** Whether `entry` is a migration: one copied into `src/tiny/migrations`. */
export const isMigration = (entry: FileEntry) => {
  return path.posix.dirname(fileEntry(entry).to) === MIGRATIONS_DIR;
};

/** `entry`, for people: its path, or `from → to`. */
export const describeFileEntry = (entry: FileEntry) => {
  const { from, to } = fileEntry(entry);
  return from === to ? to : `${from} → ${to}`;
};

/** Whether `scaffold`, or one it's made of, is one `test` matches. */
export const someScaffold = (scaffold: Scaffold, test: (scaffold: Scaffold) => boolean): boolean => {
  if (test(scaffold)) {
    return true;
  }
  return (
    scaffold.kind === 'compound' &&
    Object.values(scaffold.scaffolds).some((each) => {
      return someScaffold(each, test);
    })
  );
};
