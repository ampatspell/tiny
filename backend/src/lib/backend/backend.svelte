<script lang="ts">
  import { page } from '$app/state';
  import type { Snippet } from 'svelte';
  import Navigation from './navigation/navigation.svelte';
  import { setSidebars } from '../sidebar/model.svelte.ts';
  import { useBroadcastChannel } from '../broadcast.svelte.ts';

  let { children }: { children: Snippet } = $props();

  setSidebars();

  // Listens to the app's other tabs, such as for another tab's saves
  useBroadcastChannel();
</script>

<div class="backend">
  {#if !page.error}
    <div class="navigation">
      <Navigation />
    </div>
  {/if}
  <div class="content">
    {@render children()}
  </div>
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
      display: flex;
      flex-direction: column;
    }
  }
</style>
