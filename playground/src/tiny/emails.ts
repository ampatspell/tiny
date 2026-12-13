import { defineEmails, email } from '@ampatspell/tiny/emails';
import welcome from './emails/welcome.svelte';

// The app's emails, by name, for `emails` from `@ampatspell/tiny/server`: each with demo props, its `sample`
export default defineEmails(() => ({
  welcome: email({
    component: welcome,
    sample: { name: 'Zeeba', url: 'http://localhost:5173/_admin' },
  }),
}));
