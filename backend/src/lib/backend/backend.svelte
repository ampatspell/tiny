<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import Menu from './navigation/menu/menu.svelte';
  import { setMenu } from './navigation/menu/context.svelte.ts';
  import Navigation from './navigation/navigation.svelte';
  import { compact } from '#lib/media-queries.js';
  import Preview from '#lib/preview/preview.svelte';
  import { setSidebars } from '../sidebar/context.svelte.ts';
  import SplitView from '../split-view.svelte';
  import { setPreview } from '#lib/preview/model.svelte.js';

  let { children }: { children: Snippet } = $props();

  setSidebars();
  let menu = setMenu();
  let preview = setPreview();

  let hasNavigation = $derived(!page.error);
  let isCompact = $derived(compact.current);
  let hasBar = $derived(hasNavigation && !isCompact);
  let hasMenu = $derived(hasNavigation && isCompact && menu.isOpen);

  // The navigation bar is back: the menu would be open once more as soon as it's compact
  $effect(() => {
    if (!isCompact) {
      menu.close();
    }
  });

  let onkeydown = (e: KeyboardEvent) => {
    // As its button does, which an error's page doesn't have either
    if (hasNavigation && preview.onKey(e)) {
      menu.close();
    }
  };
</script>

<svelte:window {onkeydown} />

<div class="backend">
  {#if hasBar}
    <div class="navigation">
      <Navigation />
    </div>
  {/if}
  <SplitView model={preview.sidebar}>
    {#snippet sidebar()}
      <Preview />
    {/snippet}
    {@render children()}
  </SplitView>
  {#if hasMenu}
    <Menu />
  {/if}
</div>

<style lang="scss">
  .backend {
    flex: 1;
    display: flex;
    flex-direction: row;
    > .navigation {
      display: flex;
      flex-direction: column;
    }
  }
</style>
