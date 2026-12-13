// Throws if imported on the client
import '$app/server';
import dedent from 'dedent';

/**
 * `dedent`, leaving interpolated values as they are: a multi-line one on a line of the template's own indentation keeps
 * its lines' indentation, and backslashes in one (`\n`) stay as they are.
 */
export const text = dedent.withOptions({ alignValues: true, escapeSpecialCharacters: false });
