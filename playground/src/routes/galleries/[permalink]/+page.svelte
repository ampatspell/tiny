<script lang="ts">
  import { page } from '$app/state';
  import { files } from '@ampatspell/tiny-backend/files.svelte';
  import { getGalleryByPermalink } from '#tiny/resources/galleries/galleries.remote.js';

  let permalink = $derived(page.params.permalink!);
  let gallery = $derived(await getGalleryByPermalink(permalink));
  let name = $derived(gallery.name);

  // The app's preview variant, `400x400` (thumbnails.ts)
  let images = $derived.by(() => {
    return gallery.files.map(({ id, name, file }) => {
      return { id, name, url: files.asRemote(file)?.url };
    });
  });
</script>

<svelte:head>
  <title>{name}</title>
</svelte:head>

<div class="gallery">
  {#each images as image (image.id)}
    <img src={image.url} alt={image.name} loading="lazy" />
  {/each}
</div>

<style lang="scss">
  .gallery {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding: 10px;
    > img {
      width: 120px;
      object-fit: contain;
    }
  }
</style>
