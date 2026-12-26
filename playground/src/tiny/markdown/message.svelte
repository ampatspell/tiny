<script lang="ts">
  import type { Snippet } from 'svelte';

  // The `message` variant's markdown styles, over `.markdown`'s in `src/lib/markdown.scss`
  let { children }: { children: Snippet } = $props();
</script>

<div class="message">
  {@render children()}
</div>

<style lang="scss">
  .message {
    :global(.markdown) {
      --markdown-spacing: 0.75em;
      --markdown-code-border-size: 0px;
      --markdown-table-border-size: 1px;
    }

    :global(a) {
      text-decoration-style: dotted;
    }
  }
</style>
