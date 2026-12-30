import { JOBS_FILE } from '../../../paths.js';
import { addTinyJobs } from '../edits/define.js';
import type { Generator } from '../generator.js';
import { resource } from './resource.js';

/** The backend's jobs resource, which has no files. */
const jobsResource = resource('jobs', {
  hint: "the app's background jobs in the admin, with tiny's own, such as backups",
  about: [
    "The backend's jobs resource: the app's background jobs in the admin, each to start and cancel.",
    `Also adds tiny's own jobs, such as backups, to ${JOBS_FILE}, first, unless it has them. Creates it if needed.`,
  ],
});

/** `tiny generate jobs`: the app's background jobs in the admin, and a `jobs.ts` with tiny's own. Safe to rerun. */
export const jobs: Generator = {
  ...jobsResource,
  run: async (context) => {
    await jobsResource.run(context);
    addTinyJobs(context.workspace);
  },
};
