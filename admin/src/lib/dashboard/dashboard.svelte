<script lang="ts">
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import Item from './item.svelte';
  import { loadDashboard } from './items';

  // Awaited here, and each item awaits its own remote data, all in the same boundary: the dashboard shows
  // once every item has loaded, never one by one.
  let items = $derived(await loadDashboard());
</script>

{#if items.length}
  <Page label="Dashboard">
    {#each items as item (item.name)}
      <Section title={item.title}>
        <Item {item} />
      </Section>
    {/each}
  </Page>
{:else}
  <Placeholder icon={TablerBalloon} label="no dashboard items" />
{/if}
