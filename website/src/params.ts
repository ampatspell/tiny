import { defineParams } from '@sveltejs/kit/params';
import * as v from 'valibot';
// Node imports this file itself, as the site is built: with the files' own extensions
import { names as docs } from '#lib/docs/docs.ts';
import { names as modules } from '#lib/api/modules.ts';

/** The routes' matchers: `[name=doc]` and `[...name=module]` are only for those there are, so that any other is a 404. */
export const params = defineParams({
  doc: v.picklist(docs),
  module: v.picklist(modules),
});
