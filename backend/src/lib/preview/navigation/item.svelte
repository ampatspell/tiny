<script lang="ts">
  import Item, { type ItemVariant } from '#lib/backend/navigation/item.svelte';
  import { useMenu } from '#lib/backend/navigation/menu/context.svelte.js';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightFilled from '#lib/icons/tabler--layout-sidebar-right-filled.svelte';
  import { usePreview } from '../model.svelte.ts';

  let { variant }: { variant?: ItemVariant } = $props();

  let menu = useMenu();
  let preview = usePreview();
  let sidebar = $derived(preview.sidebar);
  let isOpen = $derived(sidebar.isOpen);
  let icon = $derived(isOpen ? TablerLayoutSidebarRightFilled : TablerLayoutSidebarRight);
  let name = $derived(isOpen ? 'Close preview' : 'Open preview');

  let onClick = () => {
    sidebar.toggle();
    menu?.close();
  };
</script>

<div class="preview" {@attach sidebar.asReference}>
  <Item {variant} {icon} {name} isCurrent={isOpen} {onClick} />
</div>

<style lang="scss">
  .preview {
    display: contents;
  }
</style>
