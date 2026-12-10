// Prompts' answers: a cancelled one (Ctrl+C, Escape) ends the command.
import { cancel, isCancel } from '@clack/prompts';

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
