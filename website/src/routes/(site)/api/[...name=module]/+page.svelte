<script lang="ts">
  import { page } from '$app/state';
  import { modules } from '#lib/api/modules.js';
  import { getModule } from '#lib/api/modules.remote.js';
  import Article from '#lib/site/article.svelte';

  let name = $derived(page.params.name!);
  let module = $derived(modules.find((module) => module.name === name));
  let current = $derived(await getModule(name));
</script>

<svelte:head>
  <title>{module?.title} · tiny API</title>
  <meta name="description" content={module?.description} />
</svelte:head>

{#if current}
  <Article tree={current.tree} headings={current.headings} />
{/if}
