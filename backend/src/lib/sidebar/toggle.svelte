<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import TablerDotsVertical from '#lib/icons/tabler--dots-vertical.svelte';
  import TablerX from '#lib/icons/tabler--x.svelte';
  import type { Component } from 'svelte';
  import type { Sidebar } from './context.svelte.ts';

  let {
    sidebar,
    icon: closed = TablerDotsVertical,
  }: {
    sidebar: Sidebar;
    /** Its icon while the sidebar is closed. */
    icon?: Component;
  } = $props();

  let isCompact = $derived(sidebar.isCompact);
  let isOpen = $derived(sidebar.isOpen);
  let icon = $derived(isOpen ? TablerX : closed);
  let element = $state<HTMLDivElement>();

  $effect(() => {
    if (element) {
      const reference = element;
      sidebar.reference = reference;
      return () => {
        if (sidebar.reference === reference) {
          sidebar.reference = undefined;
        }
      };
    }
  });
</script>

{#if isCompact}
  <div class="toggle" bind:this={element}>
    <Button label="Toggle sidebar" variant="light" isExpanded={isOpen} onClick={sidebar.toggle}>
      <Icon {icon} />
    </Button>
  </div>
{/if}

<style lang="scss">
  .toggle {
    display: flex;
    flex-direction: row;
  }
</style>
