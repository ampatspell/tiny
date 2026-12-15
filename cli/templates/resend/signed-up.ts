// Throws if imported on the client
import '$app/server';
import { sendEmail, type OnSignedUp } from '@ampatspell/tiny/server';

/** Sends the welcome email to whoever signs up. */
export const onSignedUp: OnSignedUp = async ({ user, event }) => {
  const url = new URL('/_admin', event.url).href;
  const { email } = user;
  await sendEmail({
    name: 'welcome',
    props: { name: email, url },
    to: email,
  });
};
