import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { ErrorCode } from '#lib/errors.js';

/** A variant's contents never change: a new upload is a new variant, with a new id. */
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

/**
 * Uploads are served from the app's own origin: opened directly, an uploaded HTML or SVG file runs no scripts and
 * loads nothing. Images shown in pages (`<img>`) are unaffected.
 */
const CONTENT_SECURITY_POLICY = "sandbox; default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'";

/** `Content-Disposition`: shown in the browser, or downloaded (`attachment`); saved as `filename` either way. */
const disposition = (type: 'inline' | 'attachment', filename: string) => {
  return `${type}; filename*=UTF-8''${encodeURIComponent(filename)}`;
};

/** Serves a file's variant by its id; `?download` downloads it instead of showing it. */
export const GET: RequestHandler = async ({ params, url, request, locals }) => {
  const etag = `"${params.id}"`;
  if (request.headers.get('if-none-match') === etag) {
    return new Response(null, { status: 304, headers: { etag, 'cache-control': CACHE_CONTROL } });
  }

  const opened = await locals.files.variant(params.id);
  if (!opened) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }

  const { variant, body } = opened;
  const type = url.searchParams.has('download') ? 'attachment' : 'inline';
  return new Response(body, {
    headers: {
      'content-type': variant.contentType,
      'content-length': String(variant.size),
      'content-disposition': disposition(type, variant.filename),
      'cache-control': CACHE_CONTROL,
      etag,
      'x-content-type-options': 'nosniff',
      'content-security-policy': CONTENT_SECURITY_POLICY,
    },
  });
};
