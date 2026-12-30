import { defineResources } from '@ampatspell/tiny/resources/define';
import { jobs } from '@ampatspell/tiny/resources/defined/jobs/jobs';

export default defineResources(() => ({
  jobs: jobs(),
}));
