<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import Navigation from './navigation/navigation.svelte';
  import Preview from '#lib/preview/preview.svelte';
  import { setSidebars } from '../sidebar/context.svelte.ts';
  import { setPreview } from '#lib/preview/model.svelte.js';
  import { getter } from '#lib/utils/options.svelte.js';

  let { children }: { children: Snippet } = $props();

  let width = $state<number>();

  setSidebars();
  setPreview({ backendWidth: getter(() => width) });
</script>

<div class="backend" bind:clientWidth={width}>
  {#if !page.error}
    <div class="navigation">
      <Navigation />
    </div>
  {/if}
  <div class="content">
    {@render children()}
  </div>
  <Preview />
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
    > .content {
      flex: 1;
      min-width: 0;
      display: flex;
      flex-direction: column;
    }
  }
</style>
