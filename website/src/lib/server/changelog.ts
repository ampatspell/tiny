// Throws if imported on the client
import '$app/server';
import { readFile } from 'node:fs/promises';
import type { MarkdownTree } from '@ampatspell/tiny/markdown/parse';
import { parseMarkdown } from './markdown.js';
import { installedPath } from './packages.js';

// The packages whose changelogs it's made of, by their folder in the repository
const folders = {
  backend: 'tiny',
  cli: 'tiny-cli',
  vite: 'tiny-vite',
  server: 'tiny-server',
  images: 'tiny-images',
  resend: 'tiny-resend',
  sentry: 'tiny-sentry',
};

/** A change in a version. */
export type ChangelogEntry = {
  /** The packages it's in the changelogs of. */
  packages: string[];
  /** The commit that made it, short. */
  commit: string | undefined;
  /** What changed, for `markdown/tree.svelte`. */
  tree: MarkdownTree;
};

/** A version, of all the packages: they share one. */
export type ChangelogVersion = {
  /** Its number, such as `0.52.0`. */
  version: string;
  /** What changed in it. */
  entries: ChangelogEntry[];
};

/** The entries in a changelog, as Changesets writes it, each with its version. */
const entriesOf = (changelog: string) => {
  const [, ...versions] = changelog.split(/^## /m);
  return versions.flatMap((section) => {
    const version = section.split('\n', 1)[0].trim();
    return section
      .split(/^(?=- |### )/m)
      .filter((part) => part.startsWith('- '))
      .map((part) => ({ version, text: part.slice(2).replace(/^ {2}/gm, '').trim() }));
  });
};

/** Whether an entry only says that the packages it depends on have a new version. */
const isDependencies = (text: string) => {
  return /^(Updated dependencies|@ampatspell\/\S+@)/.test(text);
};

const loadEntry = async (text: string, packages: string[]): Promise<ChangelogEntry> => {
  const [, commit, body] = /^(?:([0-9a-f]{7,}): )?(.*)$/s.exec(text)!;
  return { packages, commit, tree: await parseMarkdown(body) };
};

/**
 * Reads the changelogs of the packages installed as one, the latest version first. An entry that's in several of them is
 * there once.
 */
export const loadChangelog = async () => {
  const versions = new Map<string, Map<string, string[]>>();
  for (const [folder, name] of Object.entries(folders)) {
    const source = `${folder}/CHANGELOG.md`;
    const entries = entriesOf(await readFile(installedPath(source), 'utf8'));
    if (!entries.length) {
      throw new Error(`${source} has no entries`);
    }
    for (const { version, text } of entries) {
      if (!isDependencies(text)) {
        const texts = versions.get(version) ?? new Map<string, string[]>();
        versions.set(version, texts.set(text, [...(texts.get(text) ?? []), name]));
      }
    }
  }
  const sorted = [...versions].sort(([a], [b]) => b.localeCompare(a, 'en', { numeric: true }));
  return await Promise.all(
    sorted.map(async ([version, texts]): Promise<ChangelogVersion> => {
      const entries = await Promise.all([...texts].map(([text, packages]) => loadEntry(text, packages)));
      return { version, entries };
    }),
  );
};
