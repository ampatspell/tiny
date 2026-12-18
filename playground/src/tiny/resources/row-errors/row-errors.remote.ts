import { error } from '@sveltejs/kit';
import { command, query } from '$app/server';
import * as v from 'valibot';
import { arrayChanges, assertRole, handleArrayChanges } from '@ampatspell/tiny/server';

/** Links to edit, stored nowhere. */
export const getRowErrors = query(async () => {
  await assertRole('admin');
  return {
    id: 'row-errors',
    links: [
      { id: 'one', title: 'One' },
      { id: 'two', title: 'Two' },
      { id: 'three', title: 'Three' },
    ],
  };
});

/** Rejects any changes, without saving them: for a title that's `taken`, a deleted link, or else all of the links. */
export const saveRowErrors = command(v.object({ links: arrayChanges({ title: v.string() }) }), async ({ links }) => {
  await assertRole('admin');
  const assertTitle = (title: string | undefined) => {
    if (title === 'taken') {
      error(409, 'Title is already used', { code: 'link-title-taken' });
    }
  };
  await handleArrayChanges(links, {
    added: async ({ title }) => assertTitle(title),
    updated: async (_, { title }) => assertTitle(title),
    deleted: async () => {
      error(409, 'Link is used on the home page', { code: 'link-used' });
    },
  });
  error(409, 'Too many links', { code: 'too-many-links' });
});
