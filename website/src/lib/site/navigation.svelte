<script lang="ts">
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import type { PageGroup } from './links';

  let { label, groups }: { label: string; groups: PageGroup[] } = $props();

  let element = $state<HTMLElement>();

  onMount(() => {
    // A page far down the list, opened by its URL
    element?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest' });
  });
</script>

<nav class="navigation" aria-label={label} bind:this={element}>
  {#each groups as group (group.title)}
    <div class="group">
      <div class="title">{group.title}</div>
      {#each group.links as { name, title, href } (name)}
        {const isCurrent = $derived(page.params.name === name)}
        <a class={['item', { current: isCurrent }]} {href} aria-current={isCurrent ? 'page' : undefined}>
          <!-- A module's long name breaks after a slash -->
          {#each title.split(/(?<=\/)/) as part, index (index)}{part}<wbr />{/each}
        </a>
      {/each}
    </div>
  {/each}
</nav>

<style lang="scss">
  .navigation {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 20px 0;
    > .group {
      display: flex;
      flex-direction: column;
      > .title {
        padding: 5px 20px;
        font-size: var(--tiny-font-size-small);
        color: var(--tiny-faded-color-1);
      }
      > .item {
        padding: 5px 20px;
        text-decoration: none;
        overflow-wrap: anywhere;
        transition: 0.15s ease-in-out background-color;
        &:hover {
          background: var(--tiny-selected-background-color-1);
        }
        &.current {
          background: var(--tiny-selected-background-color-1);
          font-weight: 700;
        }
      }
    }
  }
</style>
