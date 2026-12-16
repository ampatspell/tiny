import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ErrorCode } from '#lib/errors.js';
import { assertUser } from '#lib/server/auth.js';
import { uploadRoles } from '#lib/auth/_uploads.js';

/** The header with the uploaded file's name, URI-encoded: headers are ASCII only. */
const FILENAME_HEADER = 'x-filename';

/**
 * Stores the request's body, the file's bytes as they are, as a new file; responds with it and its variants. The
 * body's `content-type` is the file's, and `x-filename` its name. For the users `uploadRoles` lets upload: else a 401, or a 403.
 */
export const POST: RequestHandler = async ({ request, locals }) => {
  await assertUser(({ role }) => uploadRoles.includes(role) || 'Not allowed to upload files');

  const header = request.headers.get(FILENAME_HEADER);
  if (!header) {
    error(400, `Missing ${FILENAME_HEADER} header`, { code: ErrorCode.badRequest });
  }

  let filename: string;
  try {
    filename = decodeURIComponent(header);
  } catch {
    error(400, `Invalid ${FILENAME_HEADER} header`, { code: ErrorCode.badRequest });
  }

  const type = request.headers.get('content-type') ?? '';
  const file = new File([await request.arrayBuffer()], filename, { type });
  return json(await locals.files.saveFile(file), { status: 201 });
};
