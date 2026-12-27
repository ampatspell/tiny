<script lang="ts">
  import Item from '#lib/backend/navigation/item.svelte';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightFilled from '#lib/icons/tabler--layout-sidebar-right-filled.svelte';
  import { usePreview } from '../model.svelte.ts';

  let preview = usePreview();
  let sidebar = $derived(preview.sidebar);
  let isOpen = $derived(sidebar.isOpen);
  let icon = $derived(isOpen ? TablerLayoutSidebarRightFilled : TablerLayoutSidebarRight);
  let name = $derived(isOpen ? 'Close preview' : 'Open preview');

  let onClick = $derived(sidebar.toggle);
</script>

<div class="preview" {@attach sidebar.asReference}>
  <Item {icon} {name} isCurrent={isOpen} {onClick} />
</div>

<style lang="scss">
  .preview {
    display: contents;
  }
</style>
