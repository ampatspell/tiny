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
      --markdown-spacing: 0.5em;
    }

    :global(a) {
      text-decoration-style: dotted;
    }
  }
</style>
