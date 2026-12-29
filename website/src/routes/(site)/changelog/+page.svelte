<script lang="ts">
  import { getChangelog } from '#lib/changelog/changelog.remote.js';
  import Entry from '#lib/changelog/entry.svelte';
  import Columns from '#lib/site/columns.svelte';

  let versions = $derived(await getChangelog());
  let headings = $derived(versions?.map(({ version }) => ({ id: version, text: version, level: 2 })));
</script>

<svelte:head>
  <title>Changelog · tiny</title>
  <meta name="description" content="What changed in each version of tiny, in all of its packages" />
</svelte:head>

{#if versions && headings}
  <Columns {headings}>
    <main class="changelog">
      <h1>Changelog</h1>
      {#each versions as { version, entries } (version)}
        <section>
          <h2 id={version}>{version}</h2>
          {#each entries as entry, index (index)}
            <Entry {entry} />
          {/each}
        </section>
      {/each}
    </main>
  </Columns>
{/if}

<style lang="scss">
  .changelog {
    display: flex;
    flex-direction: column;
    gap: 40px;
    h1 {
      font-size: 1.75em;
    }
    h2 {
      padding-bottom: 10px;
      font-size: 1.25em;
      border-bottom: 1px solid var(--tiny-border-color);
      // Below the header, when a link goes to it
      scroll-margin-top: calc(var(--site-header-height) + 20px);
    }
  }
</style>
