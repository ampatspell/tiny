import { log, outro, text as ask } from '@clack/prompts';
import { Node, type SourceFile } from 'ts-morph';
import { hasAppFile, readAppFile, writeAppFile } from '../../files.js';
import { EMAILS_DIR, EMAILS_FILE } from '../../paths.js';
import { orExit } from '../../prompts.js';
import { addMissingImports, addProperty, findCall, keyOf, namesOf, parse } from '../../source.js';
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

/** Where `defineEmails` and `email` are imported from. */
const DEFINE = '@ampatspell/tiny/emails';

/** The email `name`'s entry in `defineEmails`: its component, and a sample to show it with. */
const entry = (name: string) => {
  return `${name}: email({ component: ${name}, sample: { name: 'Zeeba' } })`;
};

/** A new `emails.ts` with only the email `name`. */
const createEmails = (name: string) => {
  // At the template's own indentation, so `text` leaves the entry as it is
  const item = `  ${entry(name)},`;
  return (
    text`
    import { defineEmails, email } from '${DEFINE}';
    import ${name} from './emails/${name}.svelte';

    export default defineEmails(() => ({
    ${item}
    }));
  ` + '\n'
  );
};

/** `defineEmails(() => ({ … }))`'s object of emails, by their names. */
const findDefine = (file: SourceFile) => {
  const [fn] = findCall(file, 'defineEmails')?.getArguments() ?? [];
  if (!Node.isArrowFunction(fn)) {
    throw new Error(`Couldn't find \`defineEmails(() => ({ … }))\` in ${EMAILS_FILE}`);
  }
  let body: Node = fn.getBody();
  while (Node.isParenthesizedExpression(body)) {
    body = body.getExpression();
  }
  if (!Node.isObjectLiteralExpression(body)) {
    throw new Error(`${EMAILS_FILE}'s \`defineEmails\` doesn't return its emails as an object: \`=> ({ … })\``);
  }
  return body;
};

/** Whether `emails.ts` already defines the email `name`: `name: email(…)`. */
const isDefined = (file: SourceFile, name: string) => {
  return findDefine(file)
    .getProperties()
    .some((property) => {
      return Node.isPropertyAssignment(property) && keyOf(property) === name;
    });
};

/** Imports `email` with `defineEmails`, if the app doesn't yet. */
const addEmailImport = (file: SourceFile) => {
  const declaration = file.getImportDeclaration(DEFINE);
  if (!declaration) {
    addMissingImports(file, [`import { email } from '${DEFINE}';`]);
    return;
  }
  if (!namesOf(declaration).includes('email')) {
    declaration.addNamedImport('email');
  }
};

/** The app's `emails.ts` with the email `name` added: its import, its entry last, and `email` imported if it isn't. */
const addEmail = (source: string, name: string) => {
  const file = parse('emails.ts', source);
  if (isDefined(file, name)) {
    throw new Error(`${EMAILS_FILE} already defines ${name}`);
  }
  // Each edit finds its nodes again: an edit forgets those found before it
  addProperty(findDefine(file), entry(name), true);
  addEmailImport(file);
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
