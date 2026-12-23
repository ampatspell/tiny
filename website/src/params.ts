import { defineParams } from '@sveltejs/kit/params';
import * as v from 'valibot';
// Node imports this file itself, as the site is built: with the file's own extension
import { names } from '#lib/docs/docs.ts';

/** The routes' matchers: `[name=doc]` is only for docs there are, so that any other is a 404. */
export const params = defineParams({
  doc: v.picklist(names),
});
