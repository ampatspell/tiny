import TablerClockPlay from '#lib/icons/tabler--clock-play.svelte';
import { list, type BaseResourceOptions } from '../../define';
import { getJob, getJobList } from './jobs.remote';
import { JobEditor, JobsList } from './jobs.svelte';

/**
 * A list resource of the app's background jobs (`src/tiny/jobs.ts`) that were started: each with how it's doing, as it
 * goes, and buttons that start it again, cancel and delete it. Add it to the app's `defineResources`, by the name it has
 * in the backend's URLs, with any options of its own:
 *
 *   export default defineResources(() => ({
 *     …
 *     jobs: jobs(),
 *   }));
 */
export const jobs = (options: Partial<BaseResourceOptions> = {}) => {
  return list({
    icon: TablerClockPlay,
    ...options,
    list: {
      load: getJobList,
      model: JobsList,
    },
    edit: {
      load: getJob,
      model: JobEditor,
    },
  });
};
