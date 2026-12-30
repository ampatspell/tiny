/** `virtual:tiny/jobs`: the app's background jobs, from its `jobs.ts`. For the server. */
import dedent from 'dedent';
import { appModule, defineVirtualModule } from './define.js';

export const jobsModule = defineVirtualModule('virtual:tiny/jobs', () => {
  return dedent`
    /**
     * The app's jobs, by name: the default export of \`jobs.ts\`, or \`undefined\` without the file. Read when it's
     * called, as \`jobs.ts\` can import the backend's server module, which imports this one: it may not have run yet as
     * this does, and in a build, not even its module object is there then.
     */
    export const getJobDefinitions = () => {
      const module = ${appModule('jobs.ts')};
      return module?.default;
    };
  `;
});
