<script lang="ts">
  import type { Component } from 'svelte';
  import type { MonthModel } from './month.svelte.ts';
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import TablerChevronLeft from '#lib/icons/tabler--chevron-left.svelte';
  import TablerChevronRight from '#lib/icons/tabler--chevron-right.svelte';
  import Dropdown from '#lib/dropdown/basic/dropdown.svelte';

  let { month }: { month: MonthModel } = $props();
</script>

{#snippet nav(label: string, icon: Component, onClick: () => void)}
  <div class="nav">
    <Button type="button" {label} variant="light" {onClick}>
      <Icon {icon} />
    </Button>
  </div>
{/snippet}

<div class="header">
  {@render nav('Previous month', TablerChevronLeft, month.months.prev)}
  <div class="current">
    <Dropdown aria={{ 'aria-label': 'Year' }} {...month.years} />
    <Dropdown aria={{ 'aria-label': 'Month' }} {...month.months} />
  </div>
  {@render nav('Next month', TablerChevronRight, month.months.next)}
</div>

<style lang="scss">
  .header {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 5px;
    > .current {
      flex: 1;
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      gap: 5px;
    }
  }
</style>
