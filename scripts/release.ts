// Builds the libraries, publishes them to npm and pushes the branch with the tags that made. Stops before publishing
// when there are uncommitted changes, or the push would be rejected. When it fails halfway, run it again: what's
// already published is skipped.
//
// Usage: npm run release, after npm run version

import { exec, requireCommitted } from './utils.ts';

requireCommitted();
exec('git', 'push', '--dry-run', '--quiet');
exec('npm', 'run', 'build:libs');
exec('changeset', 'publish');
exec('git', 'push', '--follow-tags');
