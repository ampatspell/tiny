import { hasAppFile, keptAppFile, writeAppFile } from '../../files.js';

/** One step of `tiny bootstrap`: adds one of tiny's defaults to the app. Safe to rerun. */
export interface BootstrapStep {
  /** Runs the step in the app at `root`. */
  run(root: string): void;
}

/** A file a step adds to the app. */
export interface BootstrapFile {
  /** Path in the app. */
  file: string;
  content: string;
  /**
   * `create`: added if there is none, never overwritten (the app's to edit). `generate`: always written (the same in
   * every app).
   */
  mode: 'create' | 'generate';
}

/** A step that adds `file` to the app. */
export const fileStep = ({ file, content, mode }: BootstrapFile): BootstrapStep => {
  return {
    run: (root) => {
      if (mode === 'create' && hasAppFile(root, file)) {
        keptAppFile(file);
        return;
      }
      writeAppFile(root, file, content);
    },
  };
};
