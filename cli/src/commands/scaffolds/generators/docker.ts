import { log } from '@clack/prompts';
import { readAppFile, readPackage, writeAppFile } from '../../../files.js';
import { COMPOSE_FILE } from '../../../paths.js';
import type { Generator } from './generator.js';

/** The service in the playground's `docker-compose.yml`, which the app's is named after the app. */
const SERVICE = /^( {2})playground:(\s*)$/m;

/** `name`, from `package.json`, as a Compose service's: without its scope, lower case, other characters as `-`. */
const serviceName = (name: string) => {
  return name
    .replace(/^@[^/]+\//, '')
    .toLowerCase()
    .replaceAll(/[^a-z0-9_.-]+/g, '-')
    .replace(/^[^a-z0-9]+/, '');
};

/** Names the service in the app's `docker-compose.yml`, copied from the playground, after the app's `package.json`. */
export const docker: Generator = (root) => {
  const content = readAppFile(root, COMPOSE_FILE);
  if (content === undefined || !SERVICE.test(content)) {
    return;
  }
  const { name } = readPackage(root);
  const service = typeof name === 'string' ? serviceName(name) : '';
  if (service === '') {
    log.warn(`The app's package.json has no name: rename the playground service in ${COMPOSE_FILE} by hand`);
    return;
  }
  writeAppFile(root, COMPOSE_FILE, content.replace(SERVICE, `$1${service}:$2`), { log: false });
  log.step(`Named the service in ${COMPOSE_FILE} ${service}`);
};
