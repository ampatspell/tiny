<script lang="ts">
  import type { Snippet } from 'svelte';
  import Rejection from '../form/rejection.svelte';
  import Header from '../header/header.svelte';
  import Title from '../header/title.svelte';
  import { setSidebars, useSidebars } from '../sidebar/context.svelte.ts';
  import Toggle from '../sidebar/toggle.svelte';
  import TablerChevronLeft from '../icons/tabler--chevron-left.svelte';

  let {
    label,
    isBusy = false,
    rejection,
    children,
    navigation,
    accessories: _accessories,
  }: {
    label: string | undefined;
    isBusy?: boolean;
    /** Why what's on the page couldn't be saved: shown in the header, after the title. */
    rejection?: string;
    children: Snippet;
    navigation?: Snippet;
    accessories?: Snippet;
  } = $props();

  // The split view this page is in opens its sidebar from the left of the header, one inside it from the right
  let outer = useSidebars();
  let inner = setSidebars();
  let leading = $derived(outer.all);
  let trailing = $derived(inner.all);
</script>

<div class="page" class:busy={isBusy}>
  <Header>
    {#each leading as sidebar (sidebar)}
      <Toggle {sidebar} icon={TablerChevronLeft} />
    {/each}
    {@render navigation?.()}
    <Title {label} />
    {#if rejection}
      <div class="rejection">
        <Rejection label={rejection} isTruncated />
      </div>
    {/if}
    {#snippet accessories()}
      {@render _accessories?.()}
      {#each trailing as sidebar (sidebar)}
        <Toggle {sidebar} />
      {/each}
    {/snippet}
  </Header>
  <div class="content">
    <div class="overflow">
      {@render children()}
    </div>
  </div>
</div>

<style lang="scss">
  .page {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    > .content {
      flex: 1;
      display: flex;
      flex-direction: column;
      position: relative;
      > .overflow {
        position: absolute;
        top: 0;
        left: 0;
        bottom: 0;
        right: 0;
        overflow-x: hidden;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
      }
    }
    &.busy {
      pointer-events: none;
    }
  }
  .rejection {
    /* Right after the title, cut off before the title is, but never to less than its share */
    padding-left: 5px;
    flex-shrink: 1000;
    min-width: 40%;
  }
</style>
