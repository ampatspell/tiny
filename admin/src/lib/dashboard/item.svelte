<script lang="ts">
  import type { DashboardItem } from './items';

  let { item }: { item: DashboardItem } = $props();

  let Component = $derived(item.component);
</script>

<div class="item">
  <Component />
</div>

<style lang="scss">
  .item {
    padding: 0 10px 10px 10px;
  }
</style>
