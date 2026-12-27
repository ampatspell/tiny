<script lang="ts">
  import type { Snippet } from 'svelte';

  // A block: `<Note kind="warning">`, a blank line, markdown, a blank line, `</Note>`
  let { kind = 'info', children }: { kind?: 'info' | 'warning'; children?: Snippet } = $props();
</script>

<div class={['note', { warning: kind === 'warning' }]}>
  {@render children?.()}
</div>

<style lang="scss">
  .note {
    margin: 10px 0;
    padding: 1px 15px;
    border-left: 4px solid #8ab4f8;
    background: light-dark(#eef4ff, #1f2b3d);
    &.warning {
      border-color: #f5a623;
      background: light-dark(#fff6e5, #3a2d14);
    }
  }
</style>
