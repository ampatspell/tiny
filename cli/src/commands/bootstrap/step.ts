import { log } from '@clack/prompts';
import fs from 'node:fs';
import path from 'node:path';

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
      const target = path.join(root, file);
      const exists = fs.existsSync(target);
      if (mode === 'create' && exists) {
        log.step(`Kept ${file}`);
        return;
      }
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.writeFileSync(target, content);
      log.step(`${mode === 'generate' && exists ? 'Updated' : 'Created'} ${file}`);
    },
  };
};
