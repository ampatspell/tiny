<script lang="ts">
  import Spacer from '#lib/page/accessories/spacer.svelte';
  import type { Sidebar } from './context.svelte.ts';
  import Toggle from './toggle.svelte';

  // A sidebar's own buttons, and the one that opens and closes it, in the header above
  let { sidebar }: { sidebar: Sidebar } = $props();

  let isToggleable = $derived(sidebar.isToggleable);
  let accessories = $derived(sidebar.accessories);
</script>

{#if accessories || isToggleable}
  <div class="buttons" {@attach sidebar.asReference}>
    {#if accessories}
      <!-- From the page's own, before them -->
      <Spacer hasLine />
      {@render accessories()}
    {/if}
    {#if isToggleable}
      <Toggle {sidebar} />
    {/if}
  </div>
{/if}

<style lang="scss">
  .buttons {
    display: flex;
    flex-direction: row;
    gap: 5px;
  }
</style>
