<script lang="ts">
  import { getActiveHTMLElement } from '#lib/utils/dom.js';
  import { tick, untrack } from 'svelte';
  import type { MonthModel } from '../month.svelte.ts';

  let {
    month,
    autofocus = false,
  }: {
    month: MonthModel;
    // Takes the focus when it's shown, such as in a floater, and gives it back when it's removed
    autofocus?: boolean;
  } = $props();

  let buttons = $state<HTMLButtonElement[]>([]);

  let focus = () => {
    let idx = month.grid.findIndex((date) => date.isFocusable);
    buttons[idx]?.focus({ preventScroll: true });
  };

  let dateFor = (date: Temporal.PlainDate, key: string) => {
    switch (key) {
      case 'ArrowLeft':
        return date.subtract({ days: 1 });
      case 'ArrowRight':
        return date.add({ days: 1 });
      case 'ArrowUp':
        return date.subtract({ weeks: 1 });
      case 'ArrowDown':
        return date.add({ weeks: 1 });
      case 'Home':
        return date.subtract({ days: date.dayOfWeek - 1 });
      case 'End':
        return date.add({ days: 7 - date.dayOfWeek });
      case 'PageUp':
        return date.subtract({ months: 1 });
      case 'PageDown':
        return date.add({ months: 1 });
    }
  };

  let onKey = async (e: KeyboardEvent, date: Temporal.PlainDate) => {
    // With a modifier, it's the browser's, such as Alt and Left for back
    if (e.altKey || e.ctrlKey || e.metaKey) {
      return;
    }
    let next = dateFor(date, e.key);
    if (next) {
      e.preventDefault();
      // A files grid on the page moves its selection with the arrow keys too
      e.stopPropagation();
      month.moveTo(next);
      await tick();
      focus();
    }
  };

  $effect(() => {
    if (autofocus) {
      let previous = getActiveHTMLElement();
      untrack(focus);
      return () => {
        // Not if a click has moved it elsewhere
        let active = getActiveHTMLElement();
        if (!active || active === document.body || buttons.some((button) => button === active)) {
          previous?.focus({ preventScroll: true });
        }
      };
    }
  });
</script>

<div class="content">
  {#each month.days as day (day)}
    <div class="cell day">{day}</div>
  {/each}
  {#each month.grid as date, idx (idx)}
    <button
      bind:this={buttons[idx]}
      type="button"
      class="cell date"
      class:current={date.isCurrent}
      class:today={date.isToday}
      class:selected={date.isSelected}
      aria-label={date.formattedDate}
      aria-pressed={date.isSelected}
      aria-current={date.isToday ? 'date' : undefined}
      tabindex={date.isFocusable ? 0 : -1}
      onclick={date.onSelect}
      onkeydown={(e) => onKey(e, date.date)}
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
          --background: var(--tiny-selected-background-color-1);
          --color: var(--tiny-color);
        }
        &.today {
          --background: var(--tiny-selected-background-color-2);
          --color: var(--tiny-color);
        }
        &.selected {
          --background: var(--tiny-color);
          --color: var(--tiny-white-color);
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
