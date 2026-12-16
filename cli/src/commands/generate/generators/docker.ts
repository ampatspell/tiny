import { log } from '@clack/prompts';
import { readPackage } from '../../../files.js';
import type { Generator } from '../generator.js';

/** The service named in `docker-compose.yml` when the app's `package.json` has no name. */
const FALLBACK = 'app';

/** `name`, from `package.json`, as a Compose service's: without its scope, lower case, other characters as `-`. */
const serviceName = (name: unknown) => {
  if (typeof name !== 'string') {
    return '';
  }
  return name
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9_.-]+/g, '-')
    .replace(/^[^a-z0-9]+/, '');
};

/** `tiny generate docker`: what builds the app into a Docker image and runs it, its service named after the app. */
export const docker: Generator = {
  hint: 'a Dockerfile and docker-compose.yml that build the app and serve it with node, its data in a volume',
  description: [
    'Adds a Dockerfile, its .dockerignore and docker-compose.yml, asking before it overwrites one. The image builds',
    "the app and serves it with node; Compose runs it as a service named after the app's package.json, its data",
    '(.tiny) in a volume.',
  ].join('\n'),
  overwrites: true,
  run: async ({ workspace }) => {
    let service = serviceName(readPackage(workspace.root).name);
    if (service === '') {
      log.warn(`The app's package.json has no name: its service in docker-compose.yml is named ${FALLBACK}`);
      service = FALLBACK;
    }
    await workspace.copy('docker', service);
  },
};
