<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hasFloaters } from './floating/floaters/model.svelte';
  import Tiny from './_tiny.svelte';

  let { children }: { children?: Snippet } = $props();

  // In another, such as the admin's in one in the app's root layout: the outer one has all of it for this one's children
  let isNested = hasFloaters();
</script>

{#if isNested}
  {@render children?.()}
{:else}
  <Tiny {children} />
{/if}
