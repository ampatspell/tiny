import { defineEmails, email } from '@ampatspell/tiny/emails';
import Welcome from './emails/welcome.svelte';

// The app's emails, by name, for `getEmails()` from `@ampatspell/tiny/server`: each with demo props, its `sample`
export default defineEmails(() => ({
  welcome: email({
    component: Welcome,
    sample: { name: 'Zeeba', url: 'http://localhost:5173/_admin' },
  }),
}));
