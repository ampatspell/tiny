<script lang="ts">
  import { useResources, type Model } from './context.svelte';

  let { model }: { model: Model } = $props();

  useResources().register(() => model);
</script>
