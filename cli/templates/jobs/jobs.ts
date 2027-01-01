import { defineJobs } from '@ampatspell/tiny/jobs';

// The app's background jobs, by name: work that outlives a request, such as an email to each subscriber. Define each
// with `job()`, from `@ampatspell/tiny/jobs` too: `sendPost: job({ schema: v.object({ id: v.string() }), run: … })`.
// Tiny has its own beside them, `backup`, `tidy` and `thumbnails`: these are the names that they can't have
export default defineJobs(() => ({}));
