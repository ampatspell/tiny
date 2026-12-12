import type { Component, ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import juice from 'juice';
import { convert } from 'html-to-text';
import { emails as modules } from 'virtual:tiny/emails';
import type { Any } from '../utils/utils';

type AnyComponent = Component<Any>;

/** An email: its subject and body components, which take the same props. */
export type Email<C extends AnyComponent = AnyComponent> = {
  /** Renders the subject: its text, without markup, is the subject line. */
  subject: C;
  /** Renders the body: its styles are inlined. */
  body: C;
};

/** An app's email, as found in `src/tiny/emails/<name>/`: with the sample props its body exports as `preview`. */
export type AppEmail = Email & {
  /** The sample props the body exports as `preview`, for showing the email. */
  preview?: Record<string, unknown>;
};

/** The app's emails, keyed by folder name in `src/tiny/emails`: those with both a `subject.svelte` and a `body.svelte`. */
export const emails = Object.fromEntries(
  Object.entries(modules).filter(([, email]) => email.subject && email.body),
) as Record<string, AppEmail>;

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
 * Renders an email to a plain-text subject, an HTML body with its CSS inlined, and a plain-text body. Its components
 * are the app's (`emails.welcome`, or imported from `src/tiny/emails/welcome/`), whose styles tiny's Vite plugin
 * injects for inlining.
 */
export const renderEmail = async <C extends AnyComponent>(email: Email<C>, props: ComponentProps<C>) => {
  // `render`'s overloads, conditional on the props, don't resolve for a generic component
  const subject = await render(email.subject as AnyComponent, { props });
  const body = await render(email.body as AnyComponent, { props });

  const document = [
    '<!doctype html>',
    '<html>',
    '<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
    body.head,
    '</head>',
    `<body style="margin: 0; padding: 0;">${body.body}</body>`,
    '</html>',
  ].join('');

  return {
    subject: convert(stripComments(subject.body), { wordwrap: false }).trim(),
    html: stripComments(juice(document)),
    text: toText(stripComments(body.body)),
  };
};

/** An email rendered by `renderEmail`: its plain-text subject, its HTML body with the CSS inlined, its plain-text body. */
export type RenderedEmail = Awaited<ReturnType<typeof renderEmail>>;
