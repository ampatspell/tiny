<script lang="ts">
  import { valueFrom, type MaybeValueField } from '#lib/fields/fields/value.svelte.js';
  import { type UniversalFile } from '#lib/files.svelte.js';
  import Icon from '#lib/icon.svelte';
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import { url } from '#lib/utils/style.js';
  import Item from './item.svelte';

  let {
    file: _file,
    isSelected,
    isDeleted,
    hasError,
  }: {
    /** The file, or the field that it's edited in: shown as its image, or an icon if it isn't one. */
    file: MaybeValueField<UniversalFile | undefined>;
    /** Whether it's selected. */
    isSelected: boolean;
    /** Whether it's deleted once saved: it shows faded. */
    isDeleted?: boolean;
    /** Whether it has an error, such as an invalid field: it's tinted red. */
    hasError?: boolean;
  } = $props();

  let file = $derived(valueFrom(_file));

  let image = $derived.by(() => {
    if (file?.isImage) {
      return file.url;
    }
  });
</script>

<Item {isSelected} {hasError}>
  {#if file}
    <div class={['file', { deleted: isDeleted }]}>
      <div class="preview">
        {#if image}
          <div class="thumbnail" style:--url={url(image)} role="img" aria-label={file.name}></div>
        {:else}
          <Icon icon={TablerBalloon} label={file.name} />
        {/if}
      </div>
    </div>
  {/if}
</Item>

<style lang="scss">
  .file {
    flex: 1;
    display: flex;
    flex-direction: column;
    position: relative;
    transition: 0.15s ease-in-out opacity;
    > .preview {
      flex: 1;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      > .thumbnail {
        flex: 1;
        width: 100%;
        background: var(--url);
        background-repeat: no-repeat;
        background-position: center;
        background-size: contain;
      }
    }
    &.deleted {
      opacity: 0.5;
    }
  }
</style>
