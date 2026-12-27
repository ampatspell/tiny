<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    children,
  }: {
    /** Its rows, such as `Fields`, one below another. */
    children?: Snippet;
  } = $props();
</script>

<div class="content">
  {@render children?.()}
</div>

<style lang="scss">
  .content {
    display: flex;
    flex-direction: column;
    gap: 10px;
    /* All of the height of a form that fills the page; in any other, only what it needs */
    flex: 1 0 auto;
  }
</style>
