<script lang="ts" module>
  /** An image of a carousel: what its page has, whichever way the app stores it. */
  export type CarouselImage = {
    id: string;
    /** What it shows, for screen readers. */
    alt: string;
    /**
     * The sizes it's available in, narrowest first, each with its width and height in pixels: the browser loads the best
     * fit.
     */
    sources: { url: string; width: number; height: number }[];
  };
</script>

<script lang="ts">
  import EmblaCarousel, { type EmblaCarouselType } from 'embla-carousel';
  import { WheelGesturesPlugin } from 'embla-carousel-wheel-gestures';
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import TablerChevronLeft from '../icons/tabler--chevron-left.svelte';
  import TablerChevronRight from '../icons/tabler--chevron-right.svelte';
  import Slide from './slide.svelte';

  let {
    images,
    label,
    autofocus = false,
    index = 0,
    onSelect,
  }: {
    /** The images, in order. */
    images: CarouselImage[];
    /** Its name for screen readers. */
    label: string;
    /** Whether it takes the focus as it's shown, for the arrow keys to move it right away. @default false */
    autofocus?: boolean;
    /** The image it's on, from 0: changed, it jumps there. The first if there's none with it. @default 0 */
    index?: number;
    /** Called with the index of the image it moves to, as it starts to. */
    onSelect?: (index: number) => void;
  } = $props();

  let api: EmblaCarouselType | undefined;

  // The image it's on, or on the way to: `index`, until it's moved here
  let current = $derived(images[index] ? index : 0);

  // Where it's first rendered: from then on, Embla moves it
  let start = untrack(() => current);

  // A mouse's press stops the scroll, so on the way to an image it doesn't get one, such as a double click's second. A
  // trackpad's swipe is let through: the plugin makes it into presses, which aren't trusted
  let watchDrag = (api: EmblaCarouselType, e: MouseEvent | TouchEvent) => {
    let { target, location } = api.internalEngine();
    let isMoving = Math.abs(target.get() - location.get()) >= 2;
    return !(isMoving && e.isTrusted && e instanceof MouseEvent);
  };

  let embla = (element: HTMLElement) => {
    let carousel = EmblaCarousel(element, { watchDrag, startIndex: start }, [WheelGesturesPlugin()]);
    let update = () => {
      let selected = carousel.selectedScrollSnap();
      if (selected !== current) {
        current = selected;
        onSelect?.(selected);
      }
    };
    carousel.on('select', update).on('reInit', update);
    api = carousel;
    return () => {
      api = undefined;
      carousel.destroy();
    };
  };

  $effect(() => {
    let next = current;
    if (api && api.selectedScrollSnap() !== next) {
      // At once: it may be far, such as one picked in a grid, and the images on the way would load
      api.scrollTo(next, true);
    }
  });

  let focusElement = (element: HTMLElement) => element.focus({ preventScroll: true });

  /** Gives it the focus, for the arrow keys to move it, without scrolling the page to it. */
  export const focus = () => {
    if (api) {
      focusElement(api.rootNode());
    }
  };

  let move = (by: 1 | -1) => {
    let isInstant = prefersReducedMotion.current;
    if (by === 1) {
      api?.scrollNext(isInstant);
    } else {
      api?.scrollPrev(isInstant);
    }
  };

  // Where a mouse is over the carousel, and in which half of it: a click goes that way
  let pointer = $state<{ x: number; y: number; side: 'previous' | 'next' }>();

  // Drawn in place of the mouse's cursor; none where there's no image to go to
  let Cursor = $derived.by(() => {
    if (pointer?.side === 'previous' && current > 0) {
      return TablerChevronLeft;
    } else if (pointer?.side === 'next' && current < images.length - 1) {
      return TablerChevronRight;
    }
  });

  let pointerFor = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') {
      let { left, top, width } = (e.currentTarget as HTMLElement).getBoundingClientRect();
      let x = e.clientX - left;
      let side: 'previous' | 'next' = x < width / 2 ? 'previous' : 'next';
      return { x, y: e.clientY - top, side };
    }
  };

  let onpointermove = (e: PointerEvent) => (pointer = pointerFor(e));
  let onpointerleave = () => (pointer = undefined);

  // Where the mouse was pressed
  let pressed = 0;

  let onpointerdown = (e: PointerEvent) => (pressed = e.clientX);

  // Not a tap, as a touch swipes. Nor the click a drag ends with, which is told here, before Embla: it also stops the
  // click after a trackpad's swipe
  let onclickcapture = (e: MouseEvent) => {
    // A click is one, which Svelte's types leave out for this handler
    let clicked = pointerFor(e as PointerEvent);
    if (clicked && Math.abs(e.clientX - pressed) <= 10) {
      move(clicked.side === 'next' ? 1 : -1);
    }
  };

  let onkeydown = (e: KeyboardEvent) => {
    // With a modifier, it's the browser's, such as Alt and Left for back
    if (e.altKey || e.ctrlKey || e.metaKey) {
      return;
    }
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      move(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      move(1);
    }
  };
</script>

<!-- Fills the element it's in, which sets its height. `--padding` is the space around each image -->
<section class={['carousel', { 'has-cursor': Cursor }]} aria-roledescription="carousel" aria-label={label}>
  <!-- It takes the focus for the arrow keys -->
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <div
    class="viewport"
    role="group"
    aria-label="Images"
    tabindex="0"
    {onclickcapture}
    {onkeydown}
    {onpointerdown}
    {onpointerleave}
    {onpointermove}
    {@attach embla}
    {@attach autofocus && focusElement}
  >
    <!-- At its first image from the server on; Embla moves it from there -->
    <div class="slides" style:transform="translate3d({start * -100}%, 0, 0)">
      {#each images as image, idx (image.id)}
        <!-- The ones beside the current are loaded before they're swiped to -->
        <Slide {image} label="{idx + 1} of {images.length}" isEager={Math.abs(idx - current) <= 1} />
      {/each}
    </div>
  </div>
  {#if Cursor && pointer}
    <div class="cursor" style:--x="{pointer.x}px" style:--y="{pointer.y}px">
      <Cursor />
    </div>
  {/if}
</section>

<style lang="scss">
  .carousel {
    position: relative;
    width: 100%;
    height: 100%;
    &.has-cursor > .viewport {
      cursor: none;
    }
    > .viewport {
      height: 100%;
      overflow: hidden;
      user-select: none;
      outline: none;
      > .slides {
        height: 100%;
        display: flex;
        /* Sideways swipes are Embla's */
        touch-action: pan-y;
      }
    }
    > .cursor {
      position: absolute;
      top: 0;
      left: 0;
      color: black;
      transform: translate(calc(var(--x) - 50%), calc(var(--y) - 50%)) scale(1.5);
      pointer-events: none;
    }
  }
</style>
