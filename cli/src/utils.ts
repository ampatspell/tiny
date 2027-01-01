import dedent from 'dedent';

/** Runs `cb` and returns its result: a value that takes a few statements, without a `let` or a nested ternary. */
export const run = <T>(cb: () => T) => {
  return cb();
};

/** `content` with `section` after it, a blank line between them. */
export const appendSection = (content: string, section: string) => {
  if (content.trim() === '') {
    return section;
  }
  return `${content.trimEnd()}\n\n${section}`;
};

/**
 * `dedent`, leaving interpolated values as they are: a multi-line one on a line of the template's own indentation keeps
 * its lines' indentation, and backslashes in one (`\n`) stay as they are.
 */
export const text = dedent.withOptions({ alignValues: true, escapeSpecialCharacters: false });
