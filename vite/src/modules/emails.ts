/** `virtual:tiny/emails`: the app's emails, from its `emails/<name>/subject.svelte` and `body.svelte`. For the server. */
import dedent from 'dedent';
import { EMAILS_DIR } from '../constants.js';
import { defineVirtualModule } from './define.js';

export const emailsModule = defineVirtualModule('virtual:tiny/emails', () => {
  const pattern = JSON.stringify(`${EMAILS_DIR}/*/{subject,body}.svelte`);
  const prefix = JSON.stringify(`${EMAILS_DIR}/`);
  return dedent`
    const modules = import.meta.glob(${pattern}, { eager: true });
    /** The app's emails, keyed by folder name: their subject and body components, and the body's \`preview\` props. */
    export const emails = {};
    for (const [file, module] of Object.entries(modules)) {
      const [name, part] = file.slice(${prefix}.length).split('/');
      const email = (emails[name] ??= {});
      if (part === 'subject.svelte') {
        email.subject = module.default;
      } else {
        email.body = module.default;
        email.preview = module.preview;
      }
    }
  `;
});
