// Bumps the packages' versions from the changesets, updates the lockfile and commits it all as
// "Version packages <version>". Stops without changing anything when there are uncommitted changes, so the commit holds
// only the release, or when there are no changesets.
//
// Usage: npm run version

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { exec, requireCommitted, root } from './utils.ts';

requireCommitted();
exec('changeset', 'version');
exec('npm', 'install', '--package-lock-only');

// The packages share one version, so any of them has it
const { version } = JSON.parse(readFileSync(join(root, 'backend/package.json'), 'utf8'));
exec('git', 'add', '--all');
exec('git', 'commit', '--message', `Version packages ${version}`);
