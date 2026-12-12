import type { Component, ComponentProps } from 'svelte';
import { render } from 'svelte/server';
import juice from 'juice';
import { convert } from 'html-to-text';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyComponent = Component<any>;

/** An email: its subject and body components, which take the same props. */
export type Email<C extends AnyComponent = AnyComponent> = {
  /** Renders the subject: its text, without markup, becomes the subject line. */
  subject: C;
  /** Renders the body, styled with `<style lang="scss">` and compiled with `css="injected"`. */
  body: C;
};

type Module = { default: AnyComponent; preview?: Record<string, unknown> };

const modules = import.meta.glob<Module>('/src/emails/*/{subject,body}.svelte', { eager: true });

const parse = (key: string) => {
  const [, name, file] = key.match(/^\/src\/emails\/([^/]+)\/(subject|body)\.svelte$/) ?? [];
  return { name, file };
};

/** The app's emails, by folder name in `src/emails`, each with the sample props its body exports as `preview`. */
export const emails = Object.entries(modules).reduce<Record<string, Partial<Email> & { preview?: object }>>(
  (emails, [key, module]) => {
    const { name, file } = parse(key);
    const email = (emails[name] ??= {});
    if (file === 'subject') {
      email.subject = module.default;
    } else {
      email.body = module.default;
      email.preview = module.preview;
    }
    return emails;
  },
  {},
);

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

/** Renders an email to a plain-text subject, an HTML body with its CSS inlined, and a plain-text body. */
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
