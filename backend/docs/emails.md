# Emails

An email is a Svelte component in `src/tiny/emails`, such as `welcome.svelte`, with its props. It renders its subject
as a `<title>` in `<svelte:head>`, and styles itself with `<style lang="scss">`. Tiny's Vite plugin compiles each
component in `src/tiny/emails` with `css="injected"`, so `render()` gives its styles, for them to be inlined; one an
email imports from elsewhere renders without its styles. Their SCSS is compiled by `vitePreprocess()` in the Vite
config's `sveltekit({ preprocess })`, which bootstrap adds. An email's HTML has only its components' styles: none of
tiny's or the app's global CSS.

Email clients don't support custom properties, but `renderEmail` resolves them as it inlines the styles: one declared
on an element is used by it and those inside it, and left out of the HTML. `tiny generate bootstrap` copies the
CLI's `layout.svelte`, which takes the `subject`, frames the content, and declares the emails' colors and fonts
(`--color`, `--accent-color`, …) on its outermost element.

```svelte
<!-- src/tiny/emails/welcome.svelte -->
<script lang="ts">
  import Layout from './layout.svelte';

  let { name, url }: { name: string; url: string } = $props();
</script>

<Layout subject="Welcome, {name}">
  <h1 class="title">Hi {name}</h1>
  <a href={url}>Sign in</a>
</Layout>

<style lang="scss">
  .title {
    color: var(--accent-color);
  }
</style>
```

The app's emails are the default export of `src/tiny/emails.ts`: each defined with `email()`, named by its key, with
its `component` and a `sample`, demo props checked against the component's, for showing the email without sending it.

```ts
// src/tiny/emails.ts
import { defineEmails, email } from '@ampatspell/tiny/emails';
import Welcome from './emails/welcome.svelte';

export default defineEmails(() => ({
  welcome: email({
    component: Welcome,
    sample: { name: 'Zeeba', url: 'https://example.com' },
  }),
}));
```

`sendEmail({ name, props, to })` from `@ampatspell/tiny/server` renders the app's email by its name, its props checked
against its component's, and hands `{ to, subject, html, text }` to `deliverEmail`, exported from `src/tiny/server.ts`
(see [Hooks](modules.md#hooks)), and rejects if that throws. Without a `deliverEmail`, it logs the email in dev, and
rejects in production. It resolves to `{ delivered }`, the addresses it was delivered to: none, if it was only logged.

```ts
import { sendEmail } from '@ampatspell/tiny/server';

await sendEmail({ name: 'welcome', props: { name, url }, to: user.email });
```

`to` takes several addresses, for one email that they all get, and all see who else did. To send to people who don't
know each other, such as subscribers, call `sendEmail()` once for each: none sees the others' addresses, and each can
have props of their own, such as a link to unsubscribe. Pause between them, as a service limits how many it takes a
second, and do it in a [job](jobs.md).

Nothing is ever sent to an address at `example.com`, such as a user added to try the app with: it's logged instead, in
dev with what it says, and `deliverEmail` is only given the other addresses, if there are any.

In dev, the others are only logged too, but for [those the app lists](#who-gets-emails-in-dev).

`deliverWithResend({ apiKey, from })`, from its own package,
[`@ampatspell/tiny-resend`](https://github.com/ampatspell/tiny/blob/main/resend/README.md), is a `deliverEmail` that
sends with [Resend](https://resend.com): `tiny generate resend` installs it, and adds it to `server.ts`, with
`RESEND_API_KEY` and `EMAIL_FROM` (such as `App <hello@example.com>`), environment variables it declares in
`src/env.ts`. Without either it is `undefined`, so emails are logged in dev.

```ts
// src/tiny/server.ts
import { EMAIL_FROM, RESEND_API_KEY } from '$app/env/private';
import { deliverWithResend } from '@ampatspell/tiny-resend';

export const deliverEmail = deliverWithResend({ apiKey: RESEND_API_KEY, from: EMAIL_FROM });
```

To see them in the admin, add the emails resource to `src/tiny/resources.ts`: a list of the app's emails, each shown
rendered with its `sample`. It takes the resource's options (`label`, `icon`, `isHidden`) too, and its
name in the admin's URLs is its key. In dev, an edited email shows at once. Its mail button sends the email, with its
sample, to the signed-in admin with `sendEmail()`, and tells where it went, or that it didn't.

```ts
import { emails } from '@ampatspell/tiny/resources/defined/emails/emails';

export default defineResources(() => ({
  // …
  emails: emails(),
}));
```

To render one without sending it, `renderEmail(component, props)` from `@ampatspell/tiny/server` resolves to
`{ subject, html, text }`: the `<title>`'s text, the HTML with its CSS inlined and its custom properties resolved (by
[juice](https://github.com/Automattic/juice)), and the body as plain text (by
[html-to-text](https://github.com/html-to-text/node-html-to-text)). `getEmails()` from `@ampatspell/tiny/server`
gives the app's, typed with their props once `src/tiny/tiny.d.ts` registers them:

```ts
import { getEmails, renderEmail } from '@ampatspell/tiny/server';

const { subject, html, text } = await renderEmail(getEmails().welcome.component, { name, url });
```

## Who gets emails in dev

In dev, no one is sent an email, unless `src/tiny/server.ts` says who, as its database can be a copy of production's,
with real people in it. The rest are logged, with what they say:

```ts
// src/tiny/server.ts
import type { DevEmails } from '@ampatspell/tiny/server';

// Addresses, or all of a domain's
export const devEmails: DevEmails = ['me@mycompany.com', '@test.mycompany.com'];
```

To keep an address out of the repo, or for each developer to have their own, read it from a variable that `src/env.ts`
declares: `[DEV_EMAIL]`. One that isn't set is left out. It's only for `npm run dev`: a production build sends to
everyone, on a developer's computer too. An app that sends emails without `sendEmail()` has to see to it itself.
