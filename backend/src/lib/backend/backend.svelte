<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import Navigation from './navigation/navigation.svelte';
  import Preview from '#lib/preview/preview.svelte';
  import { setSidebars } from '../sidebar/context.svelte.ts';
  import SplitView from '../split-view.svelte';
  import { setPreview } from '#lib/preview/model.svelte.js';

  let { children }: { children: Snippet } = $props();

  setSidebars();
  let preview = setPreview();
</script>

<div class="backend">
  {#if !page.error}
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
