<script lang="ts">
  import Section from '#lib/page/section.svelte';
  import type { DashboardItem } from './items';

  let { item }: { item: DashboardItem } = $props();

  let title = $derived(item.title);
  let route = $derived(item.route);
  let Component = $derived(item.component);
</script>

{#snippet section()}
  <Section {title}>
    <div class="content">
      <Component />
    </div>
  </Section>
{/snippet}

{#if route}
  <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
  <a class="item link" href={route}>
    {@render section()}
  </a>
{:else}
  <div class="item">
    {@render section()}
  </div>
{/if}

<style lang="scss">
  .item {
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
</style>
