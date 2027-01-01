import { JOBS_FILE } from '../../../paths.js';
import type { Generator } from '../generator.js';
import { readTemplate } from '../templates.js';
import { resource } from './resource.js';

/** The backend's jobs resource, which has no files. */
const jobsResource = resource('jobs', {
  hint: "a jobs.ts for background jobs, and the admin's list of them, with tiny's own, such as backups",
  about: [
    "The backend's jobs resource: the app's background jobs in the admin, each to start and cancel.",
    `Also adds ${JOBS_FILE}, where the app defines its own, unless it has one.`,
  ],
});

/** `tiny generate jobs`: the app's background jobs in the admin, and a `jobs.ts` to define them in. Safe to rerun. */
export const jobs: Generator = {
  ...jobsResource,
  run: async (context) => {
    await jobsResource.run(context);
    const template = readTemplate('jobs', 'jobs.ts');
    context.workspace.file(JOBS_FILE, (content) => {
      if (content.trim() === '') {
        return template;
      }
      return false;
    });
  },
};
