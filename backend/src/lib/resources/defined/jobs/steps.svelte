<script lang="ts">
  import { sentenceCase } from '#lib/utils/string.js';
  import type { JobStepDetails } from './jobs.remote';

  // The steps a job has come to, with the items that failed or may not be done
  let { steps }: { steps: JobStepDetails[] } = $props();

  /** How a step is: `Running, 12 of 50, 2 failed`. */
  let describe = ({ status, progress }: JobStepDetails) => {
    let parts = [sentenceCase(status)];
    if (progress) {
      parts.push(`${progress.done} of ${progress.total}`);
      for (let status of ['failed', 'unknown'] as const) {
        if (progress[status] > 0) {
          parts.push(`${progress[status]} ${status}`);
        }
      }
    }
    return parts.join(', ');
  };
</script>

<div class="steps">
  {#each steps as step (step.name)}
    <div class="step">
      <div>{step.name}: {describe(step)}</div>
      <!-- That of a list is only of its first item that failed, which is below -->
      {#if step.error !== null && !step.progress}
        <div class="more critical">{step.error}</div>
      {/if}
      {#each step.items as item (item.key)}
        {#if item.status === 'unknown'}
          <div class="more">{item.key}: the app ended as it ran, so it may be done or not</div>
        {:else}
          <div class="more critical">{item.key}: {item.error}</div>
        {/if}
      {/each}
      {#if step.moreItems > 0}
        <div class="more">and {step.moreItems} more</div>
      {/if}
    </div>
  {/each}
</div>

<style lang="scss">
  .steps {
    display: flex;
    flex-direction: column;
    gap: 5px;
    white-space: normal;
    > .step {
      display: flex;
      flex-direction: column;
      gap: 3px;
      > .more {
        padding-left: 10px;
        font-size: var(--tiny-font-size-small);
        &.critical {
          color: var(--tiny-critical-color);
        }
      }
    }
  }
</style>
