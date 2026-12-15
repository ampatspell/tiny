import { defineTiny } from '@ampatspell/tiny/config';
import { defineEmails, email } from '@ampatspell/tiny/emails';
import __Name__ from './emails/__name__.svelte';

export default defineTiny({
  emails: defineEmails(() => ({
    __name__: email({ component: __Name__, sample: { name: 'Zeeba' } }),
  })),
});
