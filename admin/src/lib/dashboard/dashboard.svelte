<script lang="ts">
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import Page from '#lib/page/page.svelte';
  import Section from '#lib/page/section.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { loadDashboard } from './items';

  // Awaited here, and each item awaits its own remote data, all in the same boundary: the dashboard shows
  // once every item has loaded, never one by one.
  let items = $derived(await loadDashboard());
</script>

{#if items.length}
  <Page label="Dashboard">
    <div class="items">
      {#each items as item (item.name)}
        {#snippet section()}
          <Section title={item.title}>
            <div class="content">
              <item.component />
            </div>
          </Section>
        {/snippet}
        {#if item.route}
          <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
          <a class="item link" href={item.route}>
            {@render section()}
          </a>
        {:else}
          <div class="item">
            {@render section()}
          </div>
        {/if}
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
    > .item {
      display: flex;
      flex-direction: column;
      border: 1px solid var(--tiny-border-color-1);
      border-radius: 6px;
      overflow: hidden;
      &.link {
        color: inherit;
        text-decoration: none;
        transition: 0.15s ease-in-out background-color;
        &:hover {
          background: var(--tiny-selected-background-color-1);
        }
      }
      .content {
        padding: 0 10px 10px 10px;
      }
    }
  }
</style>
