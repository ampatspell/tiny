<script lang="ts">
  import type { Snippet } from 'svelte';

  // Inline: `<Duck name="Zeeba" />`, or `<Duck>a *quack*</Duck>`, in a sentence
  let { name = 'duck', loud, children }: { name?: string; loud?: true; children?: Snippet } = $props();
</script>

<span class="duck" class:loud>
  🦆 {name}{#if children}: {@render children()}{/if}
</span>

<style lang="scss">
  .duck {
    padding: 0 4px;
    border-radius: 4px;
    background: #fff3c4;
    &.loud {
      font-weight: 700;
    }
  }
</style>
