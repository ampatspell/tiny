<script lang="ts">
  import { page } from '$app/state';
  import { docs } from '#lib/docs/docs.js';
  import { getDoc } from '#lib/docs/docs.remote.js';
  import Article from '#lib/site/article.svelte';
  import { REPOSITORY } from '#lib/site/repository.js';

  let name = $derived(page.params.name!);
  let doc = $derived(docs.find((doc) => doc.name === name));
  let current = $derived(await getDoc(name));
</script>

<svelte:head>
  <title>{doc?.title} · tiny</title>
  <meta name="description" content={doc?.description} />
</svelte:head>

{#if current}
  <Article tree={current.tree} headings={current.headings}>
    <a rel="external" href="{REPOSITORY}/blob/main/{doc?.source}">This page on GitHub</a>
  </Article>
{/if}
