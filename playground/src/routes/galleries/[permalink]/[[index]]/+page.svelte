<script lang="ts">
  import { untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Carousel from '@ampatspell/tiny-images/carousel/carousel.svelte';
  import { files } from '@ampatspell/tiny/files.svelte';
  import { getGalleryByPermalink } from '#tiny/resources/galleries/galleries.remote.js';

  let permalink = $derived(page.params.permalink!);
  let gallery = $derived(await getGalleryByPermalink(permalink));
  let name = $derived(gallery.name);
  let images = $derived.by(() => {
    return files.asImages(gallery.files, {
      thumbnails: ['400x400', '1024x1024', '2048x2048'],
      alt: (row) => row.name,
    });
  });

  // The photo that's shown, from 0. Gone back to, the page has the last one's address in `shallow`. It isn't followed
  // from then on, as it changes after `index` does
  let params = $derived(untrack(() => page.shallow?.params) ?? page.params);
  let index = $derived(Number(params.index ?? 0));
  // None in an empty gallery
  let image = $derived(images.at(index) ?? images.at(0));

  // The address follows it, in place of the last, so that back leaves the gallery
  let onSelect = (selected: number) => {
    index = selected;
    let route = resolve('/galleries/[permalink]/[[index]]', { permalink, index: `${selected}` });
    void goto(route, { shallow: true, replace: true });
  };
</script>

<svelte:head>
  <title>{name}</title>
</svelte:head>

<div class="page">
  <div class="gallery">
    <Carousel {images} label={name} {index} {onSelect} autofocus />
  </div>
  <div class="rest">{image?.row.name}</div>
</div>

<style lang="scss">
  .page {
    flex: 1;
    display: flex;
    flex-direction: column;
    > .gallery {
      --padding: 50px;
      height: calc(100vh - 50px);
    }
    > .rest {
      min-height: 300vh;
      padding: 0 50px;
    }
  }
</style>
