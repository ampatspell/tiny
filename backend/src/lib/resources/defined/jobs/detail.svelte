<script lang="ts">
  import Label from '#lib/form/content/label.svelte';
  import type { Snippet } from 'svelte';

  // Something of a job's that's only shown, laid out as a field is
  let {
    label,
    isCritical = false,
    children,
  }: {
    label: string;
    isCritical?: boolean;
    children: Snippet;
  } = $props();
</script>

<div class="detail">
  <Label value={label} />
  <div class={['value', { critical: isCritical }]}>{@render children()}</div>
</div>

<style lang="scss">
  .detail {
    display: flex;
    flex-direction: column;
    gap: 5px;
    > .value {
      line-height: 1.3;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      &.critical {
        color: var(--tiny-critical-color);
      }
    }
  }
</style>
