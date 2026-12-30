import { defineJobs, tiny } from '@ampatspell/tiny/jobs';

// The app's background jobs, by name: work that outlives a request, such as an email to each subscriber. Define each
// with `job()`, from `@ampatspell/tiny/jobs` too: `sendPost: job({ schema: v.object({ id: v.string() }), run: … })`
export default defineJobs(() => ({
  // tiny's own, which nothing else does the work of: deleting what's no longer used, and making missing thumbnails
  ...tiny({
    tidy: {},
    thumbnails: {},
  }),
}));
