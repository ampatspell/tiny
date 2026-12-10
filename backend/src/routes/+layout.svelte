<script lang="ts">
  import { embedded } from '#lib/env.js';
  import Hello from '#lib/hello.svelte';
  import Tiny from '#lib/tiny.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

{#snippet content()}
  <Tiny>
    {@render children()}
  </Tiny>
{/snippet}

{#if embedded}
  {@render content()}
{:else}
  <Hello>
    {@render content()}
  </Hello>
{/if}
