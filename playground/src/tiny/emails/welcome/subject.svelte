<script lang="ts">
  import type { Props } from './body.svelte';

  let { name }: Props = $props();
</script>

Welcome to tiny, {name}
