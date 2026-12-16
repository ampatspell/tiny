// What tells coding agents about tiny in the app: a section of `AGENTS.md`, and Claude's import of that file.
import { transforms } from '@sveltejs/sv-utils';
import { readAppFile } from '../../../files.js';
import { AGENTS_FILE, CLAUDE_FILES } from '../../../paths.js';
import { readTemplate } from '../templates.js';
import type { Workspace } from '../workspace.js';

/** The section's heading, which says the app already has it. */
const SECTION = /^## Tiny\s*$/m;

/** An import of `AGENTS.md`, from the app's root or from a folder in it: `@AGENTS.md`, `@../AGENTS.md`. */
const IMPORT = /^@(?:\.{1,2}\/)*AGENTS\.md\s*$/m;

/** `content` with `section` after it, a blank line between them. */
const append = (content: string, section: string) => {
  return content.trim() === '' ? section : `${content.trimEnd()}\n\n${section}`;
};

/**
 * Adds the template `template`'s section about tiny to the app's `AGENTS.md`, unless it has one (kept, the app's to
 * edit), and imports that file in its `CLAUDE.md`, which Claude Code reads, unless one of its `CLAUDE_FILES` does or is
 * a link to it.
 */
export const addAgents = (workspace: Workspace, template: string) => {
  const section = readTemplate(template, 'agents.md');
  workspace.file(
    AGENTS_FILE,
    transforms.text(({ content }) => {
      return SECTION.test(content) ? false : append(content, section);
    }),
    { note: ': about tiny, for coding agents', kept: ': about tiny, for coding agents' },
  );

  const files = CLAUDE_FILES.map((file) => ({ file, content: readAppFile(workspace.root, file) }));
  const [root] = CLAUDE_FILES;
  const importing = files.find(({ content = '' }) => IMPORT.test(content) || SECTION.test(content));
  const existing = files.find(({ content }) => content !== undefined);
  const { file } = importing ?? existing ?? { file: root };
  workspace.file(
    file,
    transforms.text(({ content }) => {
      if (importing) {
        return false;
      }
      return append(content, file === root ? `@${AGENTS_FILE}\n` : `@../${AGENTS_FILE}\n`);
    }),
    { note: `: imports ${AGENTS_FILE}`, kept: `: imports ${AGENTS_FILE}` },
  );
};
