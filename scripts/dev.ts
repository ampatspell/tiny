// Watches the packages, and runs the playground once each has been written the first time: a watcher writes all of its
// `dist` again as it starts. Were the playground running by then, Vite would load its modules again in the middle of a
// request, Svelte's included, and the request would fail with `lifecycle_outside_component`.
//
// Stops everything when any of them stops. The packages have to be built already.
//
// Usage: npm run dev

import { concurrently, type Command, type ConcurrentlyCommandInput } from 'concurrently';
import { root } from './utils.ts';

const start = (commands: ConcurrentlyCommandInput[]) => {
  const { commands: running, result } = concurrently(commands, { cwd: root, killOthersOn: ['success', 'failure'] });
  const stopped = result.then(
    () => true,
    () => false,
  );
  return { commands: running, stopped };
};

const watch = (name: string, workspace: string, prefixColor: string) => {
  return { name, prefixColor, command: `npm run watch -w ${workspace}` };
};

/** Resolves once the watcher says it's waiting for changes, as `tsc` and `svelte-package` do after the first write. */
const written = (command: Command) => {
  return new Promise<void>((resolve) => {
    let output = '';
    const subscription = command.stdout.subscribe((chunk) => {
      output += chunk.toString();
      if (/Watching .*for .*changes/.test(output)) {
        subscription.unsubscribe();
        resolve();
      }
    });
  });
};

const watchers = start([
  watch('vite', '@ampatspell/tiny-vite', 'blue'),
  watch('server', '@ampatspell/tiny-server', 'cyan'),
  watch('cli', '@ampatspell/tiny-cli', 'yellow'),
  watch('resend', '@ampatspell/tiny-resend', 'red'),
  watch('sentry', '@ampatspell/tiny-sentry', 'gray'),
  watch('images', '@ampatspell/tiny-images', 'white'),
  watch('backend', '@ampatspell/tiny', 'magenta'),
]);

const isWritten = await Promise.race([
  Promise.all(watchers.commands.map(written)).then(() => true),
  watchers.stopped.then(() => false),
]);

let isStopped: boolean;
if (isWritten) {
  const playground = start([{ name: 'playground', prefixColor: 'green', command: 'npm run dev -w playground' }]);
  await Promise.race([watchers.stopped, playground.stopped]);
  for (const command of [...watchers.commands, ...playground.commands]) {
    command.kill();
  }
  isStopped = (await playground.stopped) && (await watchers.stopped);
} else {
  isStopped = await watchers.stopped;
}

process.exit(isStopped ? 0 : 1);
