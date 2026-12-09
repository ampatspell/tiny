import * as v from 'valibot';
import { command, getRequestEvent } from '$app/server';

export const uploadFile = command(v.object({ file: v.file() }), async ({ file }) => {
  const files = getRequestEvent().locals.files;
  return await files.save(file);
});
