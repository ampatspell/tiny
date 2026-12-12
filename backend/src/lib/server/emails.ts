import type { Component } from 'svelte';
import { render } from 'svelte/server';
import juice from 'juice';
import { convert } from 'html-to-text';
import { emails as modules } from 'virtual:tiny/emails';
import type { Any } from '../utils/utils';
import { text } from './_text';

/** An email: its subject and body components. The body takes the props; the subject the same ones, or none. */
export type Email<P extends Record<string, Any> = Any> = {
  /** Renders the subject: its text, without markup, is the subject line. */
  subject: Component<P> | Component;
  /** Renders the body: its styles are inlined. */
  body: Component<P>;
};

/**
 * The emails tiny's own features send, by name: the props each is rendered with. Each is the app's, in
 * `src/tiny/emails/<name>/`, and its feature is offered only when the app has it: without `forgot-password`, there is no
 * password reset.
 */
export type TinyEmails = {
  /** Sends a link that resets a user's password: their email address, and the page that resets it. */
  'forgot-password': { email: string; url: string };
};

/** What each of tiny's emails is for, as the admin lists it. */
const features: Record<keyof TinyEmails, string> = {
  'forgot-password': 'Password reset',
};

/** An email the app defines, by folder name, as the admin previews it. */
export type DefinedEmail = Email & {
  /** Its folder's name: `welcome` for `src/tiny/emails/welcome/`. */
  name: string;
  /** The sample props its body exports as `preview`, for showing the email. */
  preview?: Record<string, unknown>;
};

/** The app's emails, by folder name in `src/tiny/emails`: those with both a `subject.svelte` and a `body.svelte`. */
export const emails = Object.fromEntries(
  Object.entries(modules).flatMap(([name, { subject, body, preview }]) => {
    if (!subject || !body) {
      return [];
    }
    return [[name, { name, subject, body, preview } as DefinedEmail]];
  }),
);

/** Whether the app has the email `name`: a feature of tiny's that sends it is offered only if it does. */
export const hasEmail = (name: keyof TinyEmails) => {
  return name in emails;
};

/**
 * Every email, as the admin lists it: the app's, and those tiny's features send, which it may not have. Each with the
 * feature it is for, if any, and whether the app has it.
 */
export const listEmails = () => {
  const names = new Set([...Object.keys(features), ...Object.keys(emails)]);
  return [...names].sort().map((name) => ({
    name,
    feature: features[name as keyof TinyEmails] as string | undefined,
    isDefined: name in emails,
  }));
};

// Svelte's hydration markers (`<!--[-->`, `<!---->`): nothing hydrates an email.
const stripComments = (html: string) => html.replace(/<!--[\s\S]*?-->/g, '');

const toText = (html: string) => {
  return convert(html, {
    wordwrap: 80,
    selectors: [
      { selector: 'a', options: { hideLinkHrefIfSameAsText: true } },
      { selector: 'h1', options: { uppercase: false } },
    ],
  });
};

/**
 * Renders an email to a plain-text subject, an HTML body with its CSS inlined, and a plain-text body: one of `emails`,
 * or its components imported, for its props to be checked. Tiny's Vite plugin compiles emails' styles for inlining.
 */
export const renderEmail = async <P extends Record<string, Any>>(email: Email<P>, props: P) => {
  // `render`'s overloads, conditional on the props, don't resolve for a generic component
  const subject = await render(email.subject as Component<Any>, { props });
  const body = await render(email.body as Component<Any>, { props });

  // `text` indents the head's and body's lines to their place: whitespace HTML ignores, but for a `<pre>`'s
  const document = text`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        ${body.head}
      </head>
      <body style="margin: 0; padding: 0;">
        ${body.body}
      </body>
    </html>
  `;

  return {
    subject: convert(stripComments(subject.body), { wordwrap: false }).trim(),
    html: stripComments(juice(document)),
    text: toText(stripComments(body.body)),
  };
};

/** An email rendered by `renderEmail`: its plain-text subject, its HTML body with the CSS inlined, its plain-text body. */
export type RenderedEmail = Awaited<ReturnType<typeof renderEmail>>;
