import { defineEmails, email } from '@ampatspell/tiny/emails';
import __name__ from './emails/__name__.svelte';

export default defineEmails(() => ({
  __name__: email({ component: __name__, sample: { name: 'Zeeba' } }),
}));
