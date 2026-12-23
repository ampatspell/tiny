// Throws if imported on the client
import '$app/server';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { docs, type Doc } from '#lib/docs/docs.js';
import { REPOSITORY } from '#lib/site/repository.js';
import { parseMarkdown } from './markdown.js';
import { packageFolder } from './packages.js';
import { addIds, elementsOf, type Element } from './tree.js';

// Where the docs' links to the repository's files go, and what their relative ones are relative to
const FILES = `${REPOSITORY}/blob/main/`;

/** Where a file of a package in the repository, such as `backend/docs/fields.md`, is installed. */
const installedPath = (source: string) => {
  const [folder, ...rest] = source.split('/');
  const name = folder === 'backend' ? '@ampatspell/tiny' : `@ampatspell/tiny-${folder}`;
  return path.join(packageFolder(name), ...rest);
};

/** Points the links to docs to their pages here, and the others to GitHub's files. Gives those that have to work. */
const rewriteLinks = (elements: Element[], doc: Doc) => {
  return elements.flatMap((element) => {
    const href = element.properties.href;
    if (typeof href !== 'string') {
      return [];
    }
    const url = new URL(href, `${FILES}${doc.source}`);
    if (!url.href.startsWith(FILES)) {
      return [];
    }
    const hash = decodeURIComponent(url.hash.slice(1));
    const source = url.href.slice(FILES.length).replace(/#.*$/, '');
    const target = docs.find((doc) => doc.source === source);
    element.properties.href = target ? `/docs/${target.name}${url.hash}` : url.href;
    // The packages' other files, linked to on GitHub, may not be installed to look for
    const isDoc = target || !URL.canParse(href) || source.startsWith('backend/docs/');
    return isDoc ? [{ href, hash, target: target?.name }] : [];
  });
};

/** Reads a doc from the package installed, for its page: its tree, its headings, and its links to docs. */
export const loadDoc = async (name: string) => {
  const doc = docs.find((doc) => doc.name === name);
  if (!doc) {
    throw new Error(`No doc is named '${name}'`);
  }
  const tree = await parseMarkdown(await readFile(installedPath(doc.source), 'utf8'));
  const elements = elementsOf(tree);
  return { tree, headings: addIds(elements), links: rewriteLinks(elements, doc) };
};

/** Throws if one of `backend/docs` has no page, or a link between docs goes to a doc or a heading that isn't there. */
export const checkDocs = async () => {
  const files = await readdir(installedPath('backend/docs'), { recursive: true });
  const missing = files
    .filter((file) => file.endsWith('.md'))
    .map((file) => `backend/docs/${file.split(path.sep).join('/')}`)
    .filter((source) => !docs.some((doc) => doc.source === source))
    .map((source) => `${source} isn't in src/lib/docs/docs.ts`);

  const loaded = new Map(
    await Promise.all(docs.map(async (doc) => [doc.name, { doc, ...(await loadDoc(doc.name)) }] as const)),
  );
  const broken = [...loaded.values()].flatMap(({ doc, links }) => {
    return links
      .filter(({ hash, target }) => {
        const headings = target && loaded.get(target)?.headings;
        return !headings || (hash && !headings.some((heading) => heading.id === hash));
      })
      .map(({ href }) => `${doc.source} links to ${href}, which isn't there`);
  });

  const problems = [...missing, ...broken];
  if (problems.length) {
    throw new Error(`The docs have problems:\n${problems.join('\n')}`);
  }
};
