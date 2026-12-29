<script lang="ts">
  import {
    arrow as arrowMiddleware,
    computePosition,
    flip,
    offset as offsetMiddleware,
    shift,
    type OffsetOptions,
    type Placement,
  } from '@floating-ui/dom';
  import type { Snippet } from 'svelte';
  import { on } from 'svelte/events';
  import { elementContainsEventTarget } from '../utils/dom.ts';
  import { px, recordToStyle } from '../utils/style';

  let {
    children,
    label,
    offset,
    placement = 'top',
    variant = 'regular',
    isDisabled = false,
  }: {
    /** What it's beside, and shown for while the mouse is over it. */
    children?: Snippet;
    /** Its text. Without one, it isn't shown. */
    label?: string;
    /** How far from it, in pixels, or as floating-ui's `offset` takes it. @default 5 */
    offset?: OffsetOptions;
    /** The side it's on, if there's room. @default 'top' */
    placement?: Placement;
    /** Whether what it's beside is as wide as it is, or as wide as it can be, `fill`. @default 'regular' */
    variant?: 'regular' | 'fill';
    /** Whether it isn't shown, such as while a popup is open. @default false */
    isDisabled?: boolean;
  } = $props();

  let reference = $state<HTMLDivElement>();
  let tooltip = $state<HTMLDivElement>();
  let arrow = $state<HTMLDivElement>();

  let show = $state({ reference: false, tooltip: false });
  let isShown = $derived.by(() => {
    if (!label || isDisabled) {
      return false;
    }
    return show.reference || show.tooltip;
  });

  let tooltipStyle = $state<string>();
  let arrowStyle = $state<string>();

  $effect(() => {
    if (isShown && reference && tooltip && arrow) {
      computePosition(reference, tooltip, {
        placement,
        strategy: 'fixed',
        middleware: [offsetMiddleware(offset ?? 5), flip(), shift({ padding: 5 }), arrowMiddleware({ element: arrow })],
      }).then(({ x, y, placement, middlewareData }) => {
        tooltipStyle = recordToStyle({ left: px(x), top: px(y) });
        const arrow = middlewareData.arrow!;
        const side = {
          top: 'bottom',
          right: 'left',
          bottom: 'top',
          left: 'right',
        }[placement.split('-')[0]!];
        arrowStyle = recordToStyle({
          left: px(arrow.x),
          top: px(arrow.y),
          [side!]: px(-3),
        });
      });
    }
  });

  // In the browser's top layer: over whatever it's beside, such as a sidebar open over the content
  let showPopover = (element: HTMLElement) => {
    element.showPopover();
  };

  let hide = () => {
    show = { reference: false, tooltip: false };
  };

  // Only a mouse's: a finger enters as it touches, and leaves as it lifts
  let onHover = (key: keyof typeof show, isOver: boolean) => (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      show[key] = isOver;
    }
  };

  // A tap shows it, and the next one hides it, unless it's on a button, which has something else to do. After a click, it's
  // shown again only once the mouse has left and is back
  let onClick = (e: MouseEvent) => {
    const isControl = !!(e.target as Element).closest('button, a');
    const isTapped = !isShown && !isControl;
    hide();
    show.reference = isTapped;
  };

  // On the element itself, where Svelte's `onclick` isn't: iOS sends no click for a tap on what doesn't listen for it
  let clickable = (element: HTMLElement) => {
    return on(element, 'click', onClick);
  };

  // Not one on the tooltip: hidden already, its click would be on what's under it
  let onWindowPointerDown = (e: PointerEvent) => {
    if (![reference, tooltip].some((element) => elementContainsEventTarget(element, e))) {
      hide();
    }
  };
</script>

<svelte:window onpointerdowncapture={onWindowPointerDown} />

{#if isShown}
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="tooltip"
    popover="manual"
    style={tooltipStyle}
    bind:this={tooltip}
    onpointerenter={onHover('tooltip', true)}
    onpointerleave={onHover('tooltip', false)}
    {@attach showPopover}
    {@attach clickable}
  >
    <div class="content">
      <div class="label">{label}</div>
    </div>
    <div class="arrow" style={arrowStyle} bind:this={arrow}></div>
  </div>
{/if}

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class={['reference', `variant-${variant}`]}
  bind:this={reference}
  onpointerenter={onHover('reference', true)}
  onpointerleave={onHover('reference', false)}
  {@attach clickable}
>
  {@render children?.()}
</div>

<style lang="scss">
  .tooltip {
    --color: var(--tiny-tooltip-color);
    --background: var(--tiny-tooltip-background-color);
    position: fixed;
    width: max-content;
    display: flex;
    flex-direction: row;
    align-items: center;
    padding: 4px 8px;
    color: var(--color);
    background: var(--background);
    font-size: 11px;
    border-radius: 3px;
    cursor: default;
    user-select: none;
    > .content {
      max-width: 320px;
      min-width: 0;
      > .label {
        overflow-wrap: anywhere;
      }
    }
    > .arrow {
      --size: 6px;
      position: absolute;
      background: var(--background);
      width: var(--size);
      height: var(--size);
      transform: rotate(45deg);
    }
    box-shadow: var(--tiny-shadow);
  }
  .reference {
    &.variant-regular {
      width: min-content;
    }
    &.variant-fill {
      width: 100%;
      height: 100%;
      display: flex;
      flex-direction: column;
    }
  }
</style>
