<script lang="ts">
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import { getLanding } from '#lib/landing/landing.remote.js';

  // Its content is in `src/lib/landing/index.md`
  let landing = $derived(await getLanding());
</script>

<svelte:head>
  <title>{landing?.title}</title>
  <meta name="description" content={landing?.description} />
</svelte:head>

{#if landing}
  <main class="landing">
    <Tree tree={landing.tree} />
  </main>
{/if}

<style lang="scss">
  .landing {
    padding: 20px;
    max-width: 1024px;
  }
</style>
