<script lang="ts">
  import { takeFocus } from '#lib/utils/focus.js';
  import { focusDate, moveDate } from '../focus.ts';
  import type { MonthModel } from '../month.svelte.ts';

  let {
    month,
    autofocus = false,
  }: {
    month: MonthModel;
    // Takes the focus when it's shown, such as in a floater, and gives it back when it's removed
    autofocus?: boolean;
  } = $props();
</script>

<div class="content" {@attach autofocus && takeFocus((element) => focusDate(month, element))} {@attach moveDate(month)}>
  {#each month.days as day (day)}
    <div class="cell day">{day}</div>
  {/each}
  {#each month.grid as date, idx (idx)}
    <button
      type="button"
      class={['cell', 'date', { current: date.isCurrent, today: date.isToday, selected: date.isSelected }]}
      data-date={date.formattedDate}
      aria-label={date.formattedDate}
      aria-pressed={date.isSelected}
      aria-current={date.isToday ? 'date' : undefined}
      tabindex={date.isFocusable ? 0 : -1}
      onclick={date.onSelect}
    >
      {date.day}
    </button>
  {/each}
</div>

<style lang="scss">
  .content {
    user-select: none;
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 2px;
    > .cell {
      --size: 26px;
      &.day {
        font-size: var(--tiny-font-size-small);
        --width: var(--size);
        --height: min-content;
      }
      &.date {
        --width: var(--size);
        --height: var(--size);
        &:hover {
          --background: var(--tiny-selected-background-color);
          --color: var(--tiny-color);
        }
        &.today {
          --background: var(--tiny-today-background-color);
          --color: var(--tiny-color);
        }
        &.selected {
          --background: var(--tiny-checked-background-color);
          --color: var(--tiny-checked-color);
        }

        font-size: var(--tiny-font-size-medium);
        border-radius: var(--size);
        background: var(--background);
        color: var(--color);
        &:not(.current) {
          opacity: 0.25;
        }
        /* Apart from the selected day's background */
        &:focus-visible {
          outline-offset: 1px;
        }
      }
      display: flex;
      flex-direction: row;
      align-items: center;
      justify-content: center;
      width: var(--width);
      height: var(--height);
    }
  }
</style>
