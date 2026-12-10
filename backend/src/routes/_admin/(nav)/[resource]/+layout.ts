import { findResource } from '#lib/resources/registry.js';
import { error } from '@sveltejs/kit';
import type { LayoutLoad } from './$types';
import { ErrorCode } from '#lib/errors.js';

/** A resource's name, else a 404. */
export const load: LayoutLoad = ({ params }) => {
  if (!findResource(params.resource)) {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
};
