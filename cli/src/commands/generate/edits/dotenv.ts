// The app's `.env`: the variables tiny reads, as a template has them, each with what it's for.
import { DOTENV_FILE } from '../../../paths.js';
import { appendSection } from '../../../utils.js';
import type { Workspace } from '../workspace.js';

/** The line of a variable, or of one that's commented out: `TIMEZONE=`, `# ORIGIN=https://example.com`. */
const VARIABLE = /^\s*#?\s*(?:export\s+)?([A-Za-z_]\w*)\s*=/;

/** The variable that `line` sets, or would if it weren't commented out. */
const variableOf = (line: string) => {
  return VARIABLE.exec(line)?.[1];
};

/** `section`'s lines without the variables in `existing`; `undefined` if it has no other. */
const withoutExisting = (section: string, existing: (string | undefined)[]) => {
  const lines = section.split('\n').filter((line) => {
    const variable = variableOf(line);
    return variable === undefined || !existing.includes(variable);
  });
  if (lines.some((line) => variableOf(line) !== undefined)) {
    return lines.join('\n');
  }
};

/**
 * Adds `template`'s variables to the app's `.env`, last, those it doesn't have, commented out or not, with the comment
 * above them. Those it has stay as they are. Without the file, `template` itself.
 */
export const addDotenv = (workspace: Workspace, template: string) => {
  const edit = (content: string) => {
    if (content.trim() === '') {
      return template;
    }
    const existing = content.split('\n').map(variableOf);
    const sections = template
      .trimEnd()
      .split('\n\n')
      .map((section) => withoutExisting(section, existing))
      .filter((section) => section !== undefined);
    if (sections.length === 0) {
      return false;
    }
    return appendSection(content, `${sections.join('\n\n')}\n`);
  };
  const note = ': the variables tiny reads';
  workspace.file(DOTENV_FILE, edit, { note, kept: note });
};
