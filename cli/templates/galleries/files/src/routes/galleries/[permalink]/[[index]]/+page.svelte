<script lang="ts">
  import { untrack } from 'svelte';
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import Carousel from '@ampatspell/tiny-images/carousel/carousel.svelte';
  import Grid from '@ampatspell/tiny-images/grid/grid.svelte';
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { files } from '@ampatspell/tiny/files.svelte';
  import { scrollToTop } from '@ampatspell/tiny/utils/dom';
  import { getGalleryByPermalink } from '#tiny/resources/galleries/galleries.remote.js';

  let permalink = $derived(page.params.permalink!);
  let gallery = $derived(await getGalleryByPermalink(permalink));
  let name = $derived(gallery.name);
  let description = $derived(gallery.description);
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

  let carousel = $state<Carousel>();

  // One picked in the grid is shown in the carousel, at the top of the page, where the arrow keys move on from it
  let onPick = (picked: number) => {
    onSelect(picked);
    carousel?.focus();
    scrollToTop();
  };
</script>

<svelte:head>
  <title>{name}</title>
</svelte:head>

<div class="page">
  <div class="gallery">
    <Carousel bind:this={carousel} {images} label={name} {index} {onSelect} autofocus />
  </div>
  <div class="rest">
    {#if description}
      <div class="about">
        <div class="title">{name}</div>
        <Markdown source={description} />
      </div>
    {:else}
      <div class="name">{image?.row.name}</div>
    {/if}
    <div class="photos">
      <Grid {images} aspectRatio={gallery.aspectRatio} label="All photos" onSelect={onPick} />
    </div>
  </div>
</div>

<style lang="scss">
  .page {
    flex: 1;
    display: flex;
    flex-direction: column;
    > .gallery {
      --padding: 20px;
      height: calc(100vh - 40px);
    }
    > .rest {
      display: flex;
      flex-direction: column;
      gap: 30px;
      padding: 0 20px 20px;
      > .name {
        min-height: 1lh;
      }
      > .about {
        max-width: 600px;
        display: flex;
        flex-direction: column;
        gap: 20px;
        > .title {
          font-weight: 600;
        }
      }
      > .photos {
        --gap: 5px;
      }
    }
  }
</style>
