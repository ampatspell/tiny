// Prompts' answers: a cancelled one (Ctrl+C, Escape) ends the command. And the progress of what takes a while.
import { cancel, confirm, isCancel, spinner } from '@clack/prompts';

/** Ends the command as cancelled. */
export const exitCancelled = (): never => {
  cancel('Cancelled');
  process.exit(0);
};

/** A prompt's `answer`; ends the command if it was cancelled. */
export const orExit = <T>(answer: T): Exclude<T, symbol> => {
  if (isCancel(answer)) {
    return exitCancelled();
  }
  return answer as Exclude<T, symbol>;
};

/**
 * Asks `message` before a command loses data, unless its `args` have `--yes` (or `-y`); ends the command if the answer
 * is no. Without a terminal to ask in, throws `refusal`.
 */
export const confirmOrExit = async (args: string[], message: string, refusal: string) => {
  if (args.includes('--yes') || args.includes('-y')) {
    return;
  }
  if (!process.stdin.isTTY) {
    throw new Error(refusal);
  }
  const answer = orExit(await confirm({ message, initialValue: false }));
  if (!answer) {
    exitCancelled();
  }
};

/** Runs `fn` with a spinner, which says `message`, then what `fn` gives its `onProgress`. Resolves to what it did. */
export const showProgress = async <T>(message: string, fn: (onProgress: (message: string) => void) => Promise<T>) => {
  const progress = spinner();
  progress.start(message);
  try {
    const result = await fn((message) => progress.message(message));
    progress.clear();
    return result;
  } catch (error) {
    progress.error(`${message} failed`);
    throw error;
  }
};
