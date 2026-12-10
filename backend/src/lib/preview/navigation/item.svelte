<script lang="ts">
  import Item from '#lib/backend/navigation/item.svelte';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightCollapse from '#lib/icons/tabler--layout-sidebar-right-collapse.svelte';
  import type { Preview } from '../model.svelte.ts';
  import type { Component } from 'svelte';

  type State = {
    icon: Component;
    name: string;
  };

  const open: State = {
    icon: TablerLayoutSidebarRightCollapse,
    name: 'Close preview',
  };

  const closed: State = {
    icon: TablerLayoutSidebarRight,
    name: 'Open preview',
  };

  let { preview }: { preview: Preview } = $props();

  let isOpen = $derived(preview.isOpen);
  let state = $derived(isOpen ? open : closed);
  let icon = $derived(state.icon);
  let name = $derived(state.name);
  let onClick = $derived(preview.toggle);
</script>

<Item {icon} {name} isCurrent={isOpen} {onClick} />
