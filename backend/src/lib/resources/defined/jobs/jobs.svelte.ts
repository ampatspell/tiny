import { dev } from '$app/env';
import { useEvent, useEventsConnected } from '#lib/events/events.svelte.js';
import { sentenceCase } from '#lib/utils/string.js';
import { ResourceEditor } from '../../editor.svelte';
import { ResourceList } from '../../list.svelte';
import Cancel from './cancel.svelte';
import { deleteJob, getJob, getJobList, type JobDetails, type JobSummary } from './jobs.remote';
import Page from './page.svelte';
import Start from './start.svelte';

/** The app's background jobs in the sidebar: each by its name, with its status and props. */
export class JobsList extends ResourceList<JobSummary, JobDetails> {
  readonly label = ({ name, status, props }: JobSummary) => {
    const description = [sentenceCase(status)];
    if (props !== null) {
      description.push(JSON.stringify(props));
    }
    return { label: name, description: description.join(' ') };
  };

  protected readonly effect = () => {
    const refresh = () => {
      void getJobList().refresh();
    };
    useEvent('job-did-change', refresh);
    useEventsConnected(refresh);
  };
}

/** Shows how one of the app's background jobs is doing: read only, with buttons that start, cancel and delete it. */
export class JobEditor extends ResourceEditor<JobDetails> {
  readonly page = Page;
  readonly accessories = [Start, Cancel];
  readonly title = $derived(this.data.name);

  /** The job, as it is on the server. */
  readonly job = $derived(this.data);

  /** Whether it hasn't ended: it can only be cancelled then, or if it `isDue`. */
  readonly isActive = $derived(this.job.status === 'running' || this.job.status === 'cancelling');

  /** Whether it's to run by itself, and that can be cancelled: only one run by its `every` can be skipped. */
  readonly isDue = $derived.by(() => {
    const { status, startsAt, skippedAt } = this.job;
    if (status === 'waiting') {
      return true;
    }
    // Its `retry` can be due before the run that was skipped. Written as they are, they compare as text
    return startsAt !== null && (skippedAt === null || startsAt < skippedAt);
  });

  /** Whether it waits for its time, or for the app to start again, or never ran: it's then started now, not again. */
  readonly isWaiting = $derived.by(() => {
    const { status, startedAt } = this.job;
    return status === 'scheduled' || status === 'waiting' || startedAt === null;
  });

  /** Whether it has steps that it goes on from as it's started: one that's `done` begins from its beginning anyway. */
  readonly hasStepsLeft = $derived(this.job.status !== 'done' && this.job.steps.length > 0);

  /** Whether it has an `every` that it doesn't run by, as this is development: only one with `'start'` does there. */
  readonly isByHand = $derived(dev && this.job.every !== null && this.job.every !== 'start');

  readonly fields = this.define(() => ({}));

  protected readonly effect = () => {
    const { id } = this;
    const refresh = () => {
      void getJob(id).refresh();
    };
    useEvent('job-did-change', (job) => {
      // Without a status it's deleted: here, if this is busy, and its screen closes then
      const isDeletedHere = job.status === undefined && (this.busy.isBusy || this.isDestroyed);
      if (job.id === id && !isDeletedHere) {
        refresh();
      }
    });
    useEventsConnected(refresh);
  };

  protected readonly create = undefined;
  protected readonly save = async () => {};
  protected readonly destroy = $derived.by(() => {
    // One that runs by itself would only be back as the app starts again
    if (this.isActive || this.job.every !== null) {
      return undefined;
    }
    return async (id: string) => {
      await deleteJob(id);
    };
  });
}
