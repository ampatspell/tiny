import { log } from '@clack/prompts';
import path from 'node:path';
import { withApp } from '../../../app.js';
import { writeAppTypes } from '../../types.js';
import type { Generator } from './generator.js';

/** Runs the pending migrations and writes the app's tables' types, as `tiny types`: the app loaded as it is now. */
export const types: Generator = async (root) => {
  const file = await withApp(writeAppTypes);
  log.step(`Migrated, and generated ${path.relative(root, file)}`);
};
