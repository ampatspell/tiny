<script lang="ts">
  import { page } from '$app/state';
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import Contents from '#lib/docs/contents.svelte';
  import { docs } from '#lib/docs/docs.js';
  import { getDoc } from '#lib/docs/docs.remote.js';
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
  <div class="doc">
    <article class="article">
      <Tree tree={current.tree} />
      <p class="source"><a rel="external" href="{REPOSITORY}/blob/main/{doc?.source}">This page on GitHub</a></p>
    </article>
    <div class="aside">
      <Contents headings={current.headings} />
    </div>
  </div>
{/if}

<style lang="scss">
  .doc {
    display: flex;
    flex-direction: row;
    align-items: flex-start;
    > .article {
      flex: 1;
      min-width: 0;
      max-width: 800px;
      padding: 25px 20px 80px;
      > .source {
        margin-top: 40px;
        padding-top: 15px;
        border-top: 1px solid var(--tiny-border-color-1);
        font-size: var(--tiny-font-size-small);
      }
    }
    > .aside {
      position: sticky;
      top: var(--site-header-height);
      width: 240px;
      max-height: calc(100dvh - var(--site-header-height));
      flex-shrink: 0;
      overflow-y: auto;
    }
  }

  // CSS's, as in the docs' layout
  @media (max-width: 1100px) {
    .doc > .aside {
      display: none;
    }
  }
</style>
