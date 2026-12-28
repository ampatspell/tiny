import { stripVTControlCharacters } from 'node:util';
import type { ViteDevServer } from 'vite';
import type { ResolvedOptions } from './options.js';

/**
 * A line SvelteKit logs for a request in dev: its status, then `ƒ` and a remote function, or its method and path, such
 * as `200 ƒ query getCurrentUser()` and `304 GET /_admin`.
 */
const REQUEST_LINE = /^\d{3} (?:ƒ |(?:GET|HEAD|POST|PUT|PATCH|DELETE|OPTIONS) \/)/;

/**
 * Drops the lines SvelteKit logs for each request in dev, if `logging` says whether tiny logs them (`http`): it has no
 * option for that, but logs them with Vite's logger. They're told by how they look, so if that changes, they show again.
 */
export const dropRequestLines = (server: ViteDevServer, { logging }: ResolvedOptions) => {
  const http = typeof logging === 'object' ? logging.http : logging || undefined;
  if (http === undefined) {
    return;
  }
  const { logger } = server.config;
  for (const level of ['info', 'error'] as const) {
    const write = logger[level].bind(logger) as typeof logger.info;
    logger[level] = (message: string, options?: Parameters<typeof write>[1]) => {
      if (!REQUEST_LINE.test(stripVTControlCharacters(message))) {
        write(message, options);
      }
    };
  }
};
