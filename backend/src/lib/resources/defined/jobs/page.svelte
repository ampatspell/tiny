<script lang="ts">
  import Content from '#lib/form/content/content.svelte';
  import Form from '#lib/form/form.svelte';
  import Json from '#lib/json.svelte';
  import { capitalize, sentenceCase } from '#lib/utils/string.js';
  import { formatTimestamp } from '#lib/utils/time.js';
  import Detail from './detail.svelte';
  import type { JobEditor } from './jobs.svelte';
  import Steps from './steps.svelte';

  let { editor }: { editor: JobEditor } = $props();
  let job = $derived(editor.job);
</script>

<Form size="wide">
  <Content>
    <Detail label="Status">
      {sentenceCase(job.status)}{#if job.isContinued && !editor.isWaiting}, continued{/if}
    </Detail>
    {#if job.runs !== null}
      <Detail label="Runs">
        {capitalize(job.runs)}{#if editor.isByHand}, but in development only when it's started by hand{/if}
      </Detail>
    {/if}
    {#if job.startsAt}
      <Detail label="Next run">{formatTimestamp(job.startsAt)}</Detail>
    {/if}
    {#if job.skippedAt}
      <Detail label="Skipped run">{formatTimestamp(job.skippedAt)}</Detail>
    {/if}
    {#if job.startedAt}
      <Detail label="Started">{formatTimestamp(job.startedAt)}</Detail>
    {/if}
    {#if job.endedAt}
      <Detail label="Ended">{formatTimestamp(job.endedAt)}</Detail>
    {/if}
    {#if job.error !== null}
      <Detail label="Error" isCritical>{job.error}</Detail>
    {/if}
    {#if job.steps.length > 0}
      <Detail label="Steps"><Steps steps={job.steps} /></Detail>
    {/if}
    {#if typeof job.report === 'string'}
      <Detail label="Report">{job.report}</Detail>
    {:else if job.report !== null}
      <Detail label="Report"><Json data={job.report} /></Detail>
    {/if}
    {#if job.props !== null}
      <Detail label="Props"><Json data={job.props} /></Detail>
    {/if}
  </Content>
</Form>
