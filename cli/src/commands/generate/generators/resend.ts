import { readAppFile } from '../../../files.js';
import { EMAILS_FILE } from '../../../paths.js';
import { isDefined } from '../edits/define.js';
import { addVariables } from '../edits/env.js';
import { installPackages } from '../edits/package.js';
import { addHook } from '../edits/server.js';
import type { Generator } from '../generator.js';
import { readTemplate } from '../templates.js';

/** The template of what's added to the app's `env.ts` and `server.ts`. */
const TEMPLATE = 'resend';

/** The package `server.ts` sends emails with. */
const PACKAGE = '@ampatspell/tiny-resend';

/** The email sent to whoever signs up: bootstrap's, if the app still has it. */
const WELCOME = 'welcome';

/** `tiny generate resend`: sends the app's emails with Resend. Safe to rerun. */
export const resend: Generator = {
  hint: "sends the app's emails with Resend",
  description: [
    "Sends the app's emails, those sendEmail() renders, with Resend. Adds what the app doesn't have yet, in order:",
    '',
    '  dependencies  @ampatspell/tiny-resend, installed with npm',
    '  env           RESEND_API_KEY and EMAIL_FROM in src/env.ts: in dev, emails are logged without them',
    '  server        in src/tiny/server.ts, deliverEmail, which sends them; and onSignedUp, which sends the welcome',
    '                email to whoever signs up, if src/tiny/emails.ts has one',
  ].join('\n'),
  run: async ({ workspace }) => {
    await installPackages(workspace.root, [PACKAGE]);
    addVariables(workspace, readTemplate(TEMPLATE, 'env.ts'));
    const emails = readAppFile(workspace.root, EMAILS_FILE);
    if (emails !== undefined && isDefined(emails, { name: 'defineEmails', file: EMAILS_FILE }, WELCOME)) {
      addHook(workspace, readTemplate(TEMPLATE, 'signed-up.ts'), 'onSignedUp');
    }
    // Added above it
    addHook(workspace, readTemplate(TEMPLATE, 'deliver-email.ts'), 'deliverEmail');
  },
};
