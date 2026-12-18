import { execFileSync, spawnSync } from 'node:child_process';
import { join } from 'node:path';

/** The repo's root folder. */
export const root = join(import.meta.dirname, '..');

/** Runs a command in the root, and stops at one that fails: it has already printed why. */
export const exec = (command: string, ...args: string[]) => {
  const { status, error } = spawnSync(command, args, { cwd: root, stdio: 'inherit' });
  if (error) {
    throw error;
  }
  if (status !== 0) {
    process.exit(status ?? 1);
  }
};

/** Stops when there are uncommitted changes, untracked files included. */
export const requireCommitted = () => {
  if (execFileSync('git', ['status', '--porcelain'], { cwd: root, encoding: 'utf8' })) {
    console.error('There are uncommitted changes: commit or stash them first.');
    process.exit(1);
  }
};
