<script lang="ts">
  import Tooltip from '#lib/floating/tooltip.svelte';

  // Why a form couldn't be saved, such as its fields' `rejection`, read out by screen readers. With `isTruncated`, on a
  // line of its own, such as in a page's header: what doesn't fit is cut off, with all of it in a tooltip
  let { label, isTruncated = false }: { label: string; isTruncated?: boolean } = $props();
</script>

{#snippet content()}
  <div class={['rejection', { truncated: isTruncated }]} role="alert">{label}</div>
{/snippet}

{#if isTruncated}
  <Tooltip {label} variant="fill">
    {@render content()}
  </Tooltip>
{:else}
  {@render content()}
{/if}

<style lang="scss">
  .rejection {
    font-size: var(--tiny-font-size-small);
    color: var(--tiny-critical-color);
    overflow-wrap: anywhere;
    &.truncated {
      white-space: nowrap;
      text-overflow: ellipsis;
      overflow: hidden;
    }
  }
</style>
