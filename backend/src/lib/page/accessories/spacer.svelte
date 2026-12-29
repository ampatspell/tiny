<script lang="ts">
  let {
    hasLine = false,
  }: {
    /** Whether there's a line in it, such as between two groups of buttons. @default false */
    hasLine?: boolean;
  } = $props();
</script>

<!-- More space between two of a header's accessories: without a line it's empty, so there's only a gap on each side -->
<div class={['spacer', { line: hasLine }]}></div>

<style lang="scss">
  .spacer {
    &.line {
      align-self: stretch;
      width: 1px;
      margin: 0 5px;
      background: var(--tiny-border-color);
    }
  }
</style>
