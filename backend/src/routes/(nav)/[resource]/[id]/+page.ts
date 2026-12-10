import { findResource } from '#lib/resources/registry.js';
import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';
import { ErrorCode } from '#lib/errors.js';

/** Items are a list resource's only: a single resource has none. */
export const load: PageLoad = ({ params }) => {
  if (findResource(params.resource)?.kind !== 'list') {
    error(404, 'Not found', { code: ErrorCode.notFound });
  }
};
