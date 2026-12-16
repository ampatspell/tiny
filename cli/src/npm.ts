// npm, run in the app.
import { spawn, type SpawnOptions } from 'node:child_process';

/** Starts `npm …args` in `root`. */
const start = (root: string, args: string[], options: SpawnOptions) => {
  // npm is `npm.cmd` on Windows, run through the shell
  return spawn('npm', args, { cwd: root, shell: process.platform === 'win32', ...options });
};

/** Runs `npm …args` in `root`, its output in the terminal, with `env` added to the environment. Resolves to its exit code. */
export const npm = (root: string, args: string[], env: NodeJS.ProcessEnv = {}) => {
  return new Promise<number | null>((resolve, reject) => {
    start(root, args, { stdio: 'inherit', env: { ...process.env, ...env } })
      .on('error', reject)
      .on('exit', resolve);
  });
};

/** Runs `npm …args` in `root`, its output in the terminal. Throws if it fails. */
export const npmOrThrow = async (root: string, args: string[]) => {
  const code = await npm(root, args);
  if (code !== 0) {
    throw new Error(`\`npm ${args.join(' ')}\` exited with ${code}`);
  }
};

/** Runs as `npm` does, with nothing in the terminal. Resolves to its exit code and its output. */
export const npmQuiet = (root: string, args: string[], env: NodeJS.ProcessEnv = {}) => {
  return new Promise<{ code: number | null; output: string }>((resolve, reject) => {
    let output = '';
    const keep = (chunk: Buffer) => {
      output += chunk.toString();
    };
    const child = start(root, args, { stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, ...env } });
    child.stdout?.on('data', keep);
    child.stderr?.on('data', keep);
    child.on('error', reject).on('close', (code) => resolve({ code, output }));
  });
};
