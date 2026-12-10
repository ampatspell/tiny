<script lang="ts">
  import Hello from '#lib/hello.svelte';
  import type { Snippet } from 'svelte';

  // Standalone only: not mirrored when embedded, where the app's root layout is wrapped in `hello.svelte` instead
  let { children }: { children: Snippet } = $props();
</script>

<Hello>
  {@render children()}
</Hello>
