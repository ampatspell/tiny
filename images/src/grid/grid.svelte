<script lang="ts">
  import { aspectRatio as ratioFor, type AspectRatio } from '@ampatspell/tiny/utils/aspect-ratio';
  import type { CarouselImage } from '../carousel/carousel.svelte';

  let {
    images,
    label,
    aspectRatio,
    onSelect,
  }: {
    /** The images, in order. */
    images: CarouselImage[];
    /** Its name for screen readers. */
    label: string;
    /** Of the images' cells. An image of another one is shown whole, in the middle of its cell. @default '3x2' */
    aspectRatio?: AspectRatio;
    /** Called with the index of the image that's clicked. */
    onSelect?: (index: number) => void;
  } = $props();

  let cell = $derived(ratioFor(aspectRatio, '3x2'));

  // How wide an image is drawn, for the browser to choose by: one that's narrower than its cell is as tall as it. Cells
  // are about 200 pixels wide
  let sizesFor = (image: CarouselImage) => {
    let largest = image.sources.at(-1);
    if (largest) {
      let ratio = largest.width / largest.height;
      return `${Math.round(200 * Math.min(1, ratio / cell))}px`;
    }
  };
</script>

<!-- As many columns as fit, at least two. `--gap` is the space between the images -->
<div class="grid" role="group" aria-label={label} style:--aspect-ratio={cell}>
  {#each images as image, idx (image.id)}
    <button class="image" type="button" onclick={() => onSelect?.(idx)}>
      <img
        loading="lazy"
        sizes={sizesFor(image)}
        srcset={image.sources.map(({ url, width }) => `${url} ${width}w`).join(', ')}
        src={image.sources.at(0)?.url}
        alt={image.alt}
      />
    </button>
  {/each}
</div>

<style lang="scss">
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(50% - var(--gap, 15px), 185px), 1fr));
    gap: var(--gap, 15px);
    > .image {
      min-width: 0;
      aspect-ratio: var(--aspect-ratio);
      padding: 0;
      border: none;
      background: none;
      cursor: pointer;
      transition: opacity 0.15s ease-in-out;
      &:hover {
        opacity: 0.8;
      }
      > img {
        display: block;
        width: 100%;
        height: 100%;
        object-fit: contain;
      }
    }
  }
</style>
