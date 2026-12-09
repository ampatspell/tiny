<script lang="ts">
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import Page from '#lib/page/page.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import Item from './item.svelte';
  import { loadDashboard } from './items';

  // Awaited here, and each item awaits its own remote data, all in the same boundary: the dashboard shows
  // once every item has loaded, never one by one.
  let items = $derived(await loadDashboard());
</script>

{#if items.length}
  <Page label="Dashboard">
    <div class="items">
      {#each items as item (item.name)}
        <Item {item} />
      {/each}
    </div>
  </Page>
{:else}
  <Placeholder icon={TablerBalloon} label="no dashboard items" />
{/if}

<style lang="scss">
  .items {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 10px;
    padding: 10px;
  }
</style>
