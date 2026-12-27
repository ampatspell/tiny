<script lang="ts">
  import type { Snippet } from 'svelte';
  import Header from '../header/header.svelte';
  import Title from '../header/title.svelte';
  import { setSidebars, useSidebars } from '../sidebar/context.svelte.ts';
  import Buttons from '../sidebar/buttons.svelte';
  import TablerChevronLeft from '../icons/tabler--chevron-left.svelte';

  let {
    label,
    isBusy = false,
    children,
    navigation,
    accessories: _accessories,
  }: {
    /** The title in its header. */
    label: string | undefined;
    /** Whether something on it is running. @default false */
    isBusy?: boolean;
    /** The page itself, under the header, which scrolls. */
    children: Snippet;
    /** Shown in the header before its title, such as a link back. */
    navigation?: Snippet;
    /** Shown at the header's end, such as buttons. */
    accessories?: Snippet;
  } = $props();

  // The split view this page is in opens its sidebar from the left of the header, one inside it from the right
  let outer = useSidebars();
  let inner = setSidebars();
  let leading = $derived(outer.all);
  let trailing = $derived(inner.all);
</script>

<div class={['page', { busy: isBusy }]}>
  <Header>
    {#each leading as sidebar (sidebar)}
      <Buttons {sidebar} icon={TablerChevronLeft} />
    {/each}
    {@render navigation?.()}
    <Title {label} />
    {#snippet accessories()}
      {@render _accessories?.()}
      {#each trailing as sidebar (sidebar)}
        <Buttons {sidebar} />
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
      /* A sidebar open over it would cover the header's tooltips */
      isolation: isolate;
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
</style>
