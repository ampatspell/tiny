<script lang="ts">
  import Item from '#lib/backend/navigation/item.svelte';
  import TablerLayoutSidebarRight from '#lib/icons/tabler--layout-sidebar-right.svelte';
  import TablerLayoutSidebarRightCollapse from '#lib/icons/tabler--layout-sidebar-right-collapse.svelte';
  import { usePreview } from '../model.svelte.ts';

  let preview = usePreview();
  let sidebar = $derived(preview.sidebar);
  let isOpen = $derived(sidebar.isOpen);

  let state = $derived.by(() => {
    if (isOpen) {
      return {
        icon: TablerLayoutSidebarRightCollapse,
        name: 'Close preview',
      };
    } else {
      return {
        icon: TablerLayoutSidebarRight,
        name: 'Open preview',
      };
    }
  });

  let icon = $derived(state.icon);
  let name = $derived(state.name);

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
