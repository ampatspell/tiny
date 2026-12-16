// Other programs run in the terminal: litecli and its stand-ins for `tiny db`, rclone for `tiny s3`.
import { spawn } from 'node:child_process';

/** Says that `program` isn't installed and how to get it: with Homebrew on a Mac, where it has the same name, or at `url`. */
export const notInstalled = (program: string, url: string) => {
  const how = process.platform === 'darwin' ? `\`brew install ${program}\`, or see ${url}` : `see ${url}`;
  return `${program} isn't installed. To install it: ${how}`;
};

/**
 * Runs a program that owns the terminal until it exits, in the environment `env`. Resolves with its exit code, or
 * `undefined` if it isn't installed.
 */
export const interactive = async (command: string, args: string[], env: NodeJS.ProcessEnv = process.env) => {
  // Ctrl-C is for the program, not for us.
  const ignore = () => {};
  process.on('SIGINT', ignore);
  try {
    return await new Promise<number | null | undefined>((resolve, reject) => {
      spawn(command, args, { stdio: 'inherit', env })
        .on('error', (error: NodeJS.ErrnoException) => (error.code === 'ENOENT' ? resolve(undefined) : reject(error)))
        .on('exit', resolve);
    });
  } finally {
    process.off('SIGINT', ignore);
  }
};
