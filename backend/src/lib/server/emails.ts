// Throws if imported on the client
import '$app/server';
import type { Component } from 'svelte';
import { render } from 'svelte/server';
import juice from 'juice';
import { convert } from 'html-to-text';
import { parseDocument } from 'htmlparser2';
import { filter, findOne, isComment, removeElement, textContent } from 'domutils';
import serialize from 'dom-serializer';
import { emails as modules } from 'virtual:tiny/emails';
import type { Any } from '../utils/utils';
import { text } from './_text';
// `Tiny.Emails`, which the app's `src/tiny/tiny.d.ts` fills in
import type {} from '../index';

/** The app's emails, by name: the default export of `src/tiny/emails.ts` (`defineEmails()`), or none. */
export const emails = modules as Tiny.Emails;

// Parses Svelte's output without its comments, the hydration markers (`<!--[-->`, `<!---->`): nothing hydrates an email
const parse = (html: string) => {
  const document = parseDocument(html);
  filter(isComment, document.children).forEach(removeElement);
  return document;
};

// Characters stay as they are, only `&`, `<`, `>` and quotes are escaped
const toHTML = (document: ReturnType<typeof parse>) => serialize(document, { encodeEntities: 'utf8' });

// The `<title>`'s text, unescaped: the email's subject
const toSubject = (head: ReturnType<typeof parse>) => {
  const title = findOne((element) => element.name === 'title', head.children);
  return title ? textContent(title).trim() : '';
};

const toText = (html: string) => {
  return convert(html, {
    wordwrap: 80,
    selectors: [
      { selector: 'a', options: { hideLinkHrefIfSameAsText: true } },
      { selector: 'h1', options: { uppercase: false } },
      { selector: 'h2', options: { uppercase: false } },
    ],
  });
};

/**
 * Renders an email component with its props to a subject, an HTML body with its CSS inlined and custom properties
 * resolved (email clients support neither `<style>` well nor `var()`), and a plain-text body. The subject is the
 * `<title>` it sets in `<svelte:head>`. Its styles are inlined only if it, and each component it renders, is compiled
 * with `css="injected"`, as tiny's Vite plugin compiles those in `src/tiny/emails`.
 */
export const renderEmail = async <Props extends Record<string, Any>>(component: Component<Props>, props: Props) => {
  // `render`'s overloads, conditional on the props, don't resolve for a generic component
  const { head, body } = await render(component as Component<Any>, { props });
  const parsed = { head: parse(head), body: parse(body) };
  const html = toHTML(parsed.body);

  // `text` indents the head's and body's lines to their place: whitespace HTML ignores, but for a `<pre>`'s
  const document = text`
    <!doctype html>
    <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        ${toHTML(parsed.head)}
      </head>
      <body style="margin: 0; padding: 0;">
        ${html}
      </body>
    </html>
  `;

  return {
    subject: toSubject(parsed.head),
    html: juice(document),
    text: toText(html),
  };
};

/** An email rendered by `renderEmail`: its subject, its HTML with the CSS inlined, and its plain text. */
export type RenderedEmail = Awaited<ReturnType<typeof renderEmail>>;
