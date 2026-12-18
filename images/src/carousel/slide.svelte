<script lang="ts">
  import type { CarouselImage } from './carousel.svelte';

  let {
    image,
    label,
    isEager,
  }: {
    image: CarouselImage;
    // Its name for screen readers, such as "1 of 6"
    label: string;
    // Whether its image is loaded before it's in view
    isEager: boolean;
  } = $props();

  let sources = $derived(image.sources);
  let srcset = $derived(sources.map(({ url, width }) => `${url} ${width}w`).join(', '));
  let largest = $derived(sources.at(-1));

  // How wide it's drawn, for the browser to choose by: as its proportions let it, in a carousel that fills the window.
  // Without its padding, as `sizes` can't have CSS variables
  let sizes = $derived.by(() => {
    if (largest) {
      let ratio = largest.width / largest.height;
      return `min(100vw, 100vh * ${ratio.toFixed(4)})`;
    }
  });
</script>

<div class="slide" role="group" aria-roledescription="slide" aria-label={label}>
  <img src={largest?.url} {srcset} {sizes} alt={image.alt} loading={isEager ? 'eager' : 'lazy'} draggable="false" />
</div>

<style lang="scss">
  .slide {
    flex: 0 0 100%;
    min-width: 0;
    height: 100%;
    box-sizing: border-box;
    padding: var(--padding, 0);
    > img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
  }
</style>
