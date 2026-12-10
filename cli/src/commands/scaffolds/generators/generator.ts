/**
 * What a `generate` scaffold runs, by its `generator`: writes or edits a file of the app at `root` that isn't copied
 * from the playground. Safe to rerun.
 */
export type Generator = (root: string) => void | Promise<void>;
