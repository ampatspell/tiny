<script lang="ts">
  import Tiny from '#lib/tiny.svelte';
  import { setBackend } from '#lib/backend/context.svelte.js';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  // For the whole admin: its navigation, and what tells markdown it's the admin's
  setBackend();
</script>

<Tiny>
  {@render children()}
</Tiny>
