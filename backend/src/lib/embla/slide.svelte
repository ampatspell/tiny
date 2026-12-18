<script lang="ts">
  import { px } from '../utils/style.ts';
  import type { GalleryImage, GalleryPadding } from './gallery.svelte';

  let {
    image,
    label,
    padding,
    isEager,
  }: {
    image: GalleryImage;
    // Its name for screen readers, such as "1 of 6"
    label: string;
    // Around its image
    padding: GalleryPadding;
    // Whether its image is loaded before it's in view
    isEager: boolean;
  } = $props();

  let horizontal = $derived(typeof padding === 'number' ? padding : padding.horizontal);
  let vertical = $derived(typeof padding === 'number' ? padding : padding.vertical);

  let sources = $derived(image.sources);
  let srcset = $derived(sources.map(({ url, width }) => `${url} ${width}w`).join(', '));
  let largest = $derived(sources.at(-1));

  // How wide it's drawn, for the browser to choose by: as its padding and proportions let it, in a gallery that fills the
  // window
  let sizes = $derived.by(() => {
    if (largest) {
      let ratio = largest.width / largest.height;
      return `min(100vw - ${horizontal * 2}px, (100vh - ${vertical * 2}px) * ${ratio.toFixed(4)})`;
    }
  });
</script>

<div
  class="slide"
  role="group"
  aria-roledescription="slide"
  aria-label={label}
  style:--horizontal={px(horizontal)}
  style:--vertical={px(vertical)}
>
  <img src={largest?.url} {srcset} {sizes} alt={image.alt} loading={isEager ? 'eager' : 'lazy'} draggable="false" />
</div>

<style lang="scss">
  .slide {
    flex: 0 0 100%;
    min-width: 0;
    height: 100%;
    box-sizing: border-box;
    padding: var(--vertical) var(--horizontal);
    > img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }
</style>
