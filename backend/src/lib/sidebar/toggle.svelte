<script lang="ts">
  import Button from '#lib/header/button.svelte';
  import TablerChevronLeft from '#lib/icons/tabler--chevron-left.svelte';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightFilled from '#lib/icons/tabler--layout-sidebar-right-filled.svelte';
  import type { Sidebar } from './context.svelte.ts';

  // Opens and closes a sidebar
  let { sidebar }: { sidebar: Sidebar } = $props();

  let isOpen = $derived(sidebar.isOpen);
  let label = $derived(`${isOpen ? 'Close' : 'Open'} ${sidebar.label}`);
  let icon = $derived.by(() => {
    if (isOpen) {
      return TablerLayoutSidebarRightFilled;
    }
    // One on the left is a list, which the button goes back to
    return sidebar.side === 'left' ? TablerChevronLeft : TablerLayoutSidebarRight;
  });
</script>

<Button {label} {icon} onClick={sidebar.toggle} />
