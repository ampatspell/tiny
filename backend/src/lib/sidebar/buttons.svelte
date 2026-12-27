<script lang="ts">
  import Button from '#lib/header/button.svelte';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightFilled from '#lib/icons/tabler--layout-sidebar-right-filled.svelte';
  import type { Component } from 'svelte';
  import type { Sidebar } from './context.svelte.ts';

  // A sidebar's own buttons, and the one that opens and closes it, in the header above
  let {
    sidebar,
    icon: closed = TablerLayoutSidebarRight,
  }: {
    sidebar: Sidebar;
    /** Its icon while the sidebar is closed. */
    icon?: Component;
  } = $props();

  let isToggleable = $derived(sidebar.isToggleable);
  let accessories = $derived(sidebar.accessories);
  let isOpen = $derived(sidebar.isOpen);
  let label = $derived(`${isOpen ? 'Close' : 'Open'} ${sidebar.label}`);
  let icon = $derived(isOpen ? TablerLayoutSidebarRightFilled : closed);
</script>

{#if accessories || isToggleable}
  <div class={['buttons', { separate: !!accessories }]} {@attach sidebar.asReference}>
    {@render accessories?.()}
    {#if isToggleable}
      <Button {label} {icon} onClick={sidebar.toggle} />
    {/if}
  </div>
{/if}

<style lang="scss">
  .buttons {
    display: flex;
    flex-direction: row;
    gap: 5px;
    /* From the page's own, before them */
    &.separate {
      margin-left: 5px;
      padding-left: 10px;
      border-left: 1px solid var(--tiny-border-color-1);
    }
  }
</style>
