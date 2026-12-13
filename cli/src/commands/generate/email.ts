import { log, outro, text as ask } from '@clack/prompts';
import { Node, type SourceFile } from 'ts-morph';
import { hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { EMAILS_DIR, EMAILS_FILE } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { addBindingElement, addElement, addMissingImports, findCall, isCallTo, parse } from '../../source.js';
import { text } from '../../utils.js';

/** The layout the app's emails render in, which `tiny scaffolds bootstrap` copies. */
const LAYOUT = `${EMAILS_DIR}/layout.svelte`;

/** The email `name`'s component. */
const componentFile = (name: string) => {
  return `${EMAILS_DIR}/${name}.svelte`;
};

/** A new email's component: a greeting in the app's layout, its subject and props to be written. */
const component = (name: string) => {
  const subject = `${name[0].toUpperCase()}${name.slice(1)}`;
  return (
    text`
    <script lang="ts">
      import Layout from './layout.svelte';

      /** The ${name} email: whom it is for. */
      let { name }: { name: string } = $props();
    </script>

    <Layout subject="${subject}">
      <p class="text">Hi {name}</p>
    </Layout>

    <style lang="scss">
      .text {
        margin: 0;
      }
    </style>
  ` + '\n'
  );
};

/** The email `name`'s entry in `defineEmails`: its component, and a sample to show it with. */
const entry = (name: string) => {
  return `email('${name}', { component: ${name}, sample: { name: 'Zeeba' } })`;
};

/** A new `emails.ts` with only the email `name`. */
const createEmails = (name: string) => {
  // At the template's own indentation, so `text` leaves the entry as it is
  const item = `  ${entry(name)},`;
  return (
    text`
    import { defineEmails } from '@ampatspell/tiny/emails';
    import ${name} from './emails/${name}.svelte';

    export default defineEmails(({ email }) => [
    ${item}
    ]);
  ` + '\n'
  );
};

/** `defineEmails(({ email }) => [ … ])`: what it takes, and its array of emails. */
const findDefine = (file: SourceFile) => {
  const [fn] = findCall(file, 'defineEmails')?.getArguments() ?? [];
  if (!Node.isArrowFunction(fn)) {
    throw new Error(`Couldn't find \`defineEmails(({ email }) => [ … ])\` in ${EMAILS_FILE}`);
  }
  let body: Node = fn.getBody();
  while (Node.isParenthesizedExpression(body)) {
    body = body.getExpression();
  }
  if (!Node.isArrayLiteralExpression(body)) {
    throw new Error(`${EMAILS_FILE}'s \`defineEmails\` doesn't return its emails as an array: \`=> [ … ]\``);
  }
  const pattern = fn.getParameters()[0]?.getNameNode();
  if (pattern !== undefined && !Node.isObjectBindingPattern(pattern)) {
    throw new Error(`${EMAILS_FILE}'s \`defineEmails\` doesn't destructure what it's handed: \`({ email }) =>\``);
  }
  return { fn, pattern, array: body };
};

/** Whether `emails.ts` already defines the email `name`: `email('name', …)`. */
const isDefined = (file: SourceFile, name: string) => {
  return findDefine(file)
    .array.getElements()
    .some((element) => {
      const [first] = isCallTo(element, 'email') ? element.getArguments() : [];
      return Node.isStringLiteral(first) && first.getLiteralValue() === name;
    });
};

/** The app's `emails.ts` with the email `name` added: its import, its entry last, and `email` taken if it isn't. */
const addEmail = (source: string, name: string) => {
  const file = parse('emails.ts', source);
  if (isDefined(file, name)) {
    throw new Error(`${EMAILS_FILE} already defines ${name}`);
  }
  // Each edit finds its nodes again: an edit forgets those found before it
  addElement(findDefine(file).array, entry(name));
  const { fn, pattern } = findDefine(file);
  if (!pattern) {
    fn.addParameter({ name: '{ email }' });
  } else if (!pattern.getElements().some((element) => element.getName() === 'email')) {
    addBindingElement(pattern, 'email');
  }
  const imported = addMissingImports(file, [`import ${name} from './emails/${name}.svelte';`]);
  if (imported.length === 0) {
    throw new Error(`${EMAILS_FILE} already imports ${name}`);
  }
  return file.getFullText();
};

/**
 * `tiny generate email <name>`: adds an email to the app, named as given or asked for. Its component,
 * `src/tiny/emails/<name>.svelte`, in the app's layout; and its entry in `src/tiny/emails.ts`, with a sample.
 */
export const email = async (args: string[]) => {
  let name = args.join(' ').trim();
  if (!name && process.stdin.isTTY) {
    name = orExit(await ask({ message: 'Name', placeholder: 'invite' }));
  }
  if (!name) {
    throw new Error('A name is required: tiny generate email <name>');
  }
  if (!/^[a-z][a-z0-9]*$/.test(name) || name === 'email' || name === 'layout') {
    throw new Error(`${name} can't name an email: lower case letters and digits, starting with a letter`);
  }
  const root = process.cwd();
  const file = componentFile(name);
  if (hasAppFile(root, file)) {
    throw new Error(`${file} already exists`);
  }
  const current = readAppFile(root, EMAILS_FILE);
  const emails = current === undefined ? createEmails(name) : addEmail(current, name);

  writeAppFile(root, file, component(name));
  writeAppFile(root, EMAILS_FILE, emails, { note: `: defines ${name}` });

  if (!hasAppFile(root, LAYOUT)) {
    log.warn(`${file} renders in ${LAYOUT}, which the app doesn't have: tiny scaffolds bootstrap copies it`);
  }
  outro(`Generated ${name}`);
};
