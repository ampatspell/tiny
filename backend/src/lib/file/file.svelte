<script lang="ts">
  import { createFileDropModel, fileDrop } from '../file-drop.svelte.ts';
  import { files, type LocalFile, type UniversalFile } from '../files.svelte.ts';
  import { useFloaters } from '../floating/floaters/model.svelte.ts';
  import { dropdown, type DropdownItem } from '../floating/layout/dropdown.svelte';
  import { mouse } from '../floating/position';
  import TablerCircleX from '../icons/tabler--circle-x.svelte';
  import TablerPhoto from '../icons/tabler--photo.svelte';
  import { isTruthy } from '../utils/array';
  import { round } from '../utils/number';
  import { getter } from '../utils/options.svelte.ts';
  import { aan } from '../utils/string';
  import { px } from '../utils/style';
  import { isAcceptingImages } from '../utils/utils';
  import Blank from './blank.svelte';
  import Content from './content.svelte';
  import Drop from './drop.svelte';

  let {
    name,
    accept = [],
    file,
    variant,
    isRequired = false,
    onSelected,
  }: {
    // What the file is, such as a field's label, for screen readers: named with the file, or how to add one
    name?: string;
    accept?: string[];
    file: UniversalFile | undefined;
    isRequired?: boolean;
    variant: Tiny.Thumbnail;

    onSelected: (model: LocalFile | undefined) => void;
  } = $props();

  let isImage = $derived(isAcceptingImages(accept));
  let type = $derived(isImage ? 'image' : 'file');
  let clientWidth = $state<number>();
  let height = $derived(round(((clientWidth ?? 0) / 3) * 2, 0));
  let heightPx = $derived(px(height));

  let onPick = async () => {
    let file = await files.pick.file({ accept });
    if (file) {
      onSelected(file);
    }
  };

  let onDelete = () => {
    onSelected(undefined);
  };

  let floaters = useFloaters();
  let isOpen = $state(false);

  const onclick = async () => {
    type Item = DropdownItem & { perform: () => void };

    let items: Item[];
    if (file) {
      items = [
        !isRequired &&
          ({
            icon: TablerCircleX,
            label: `Remove ${type}`,
            state: 'critical',
            perform: () => onDelete(),
          } satisfies Item),
        {
          icon: TablerPhoto,
          label: `Replace ${type}`,
          perform: () => onPick(),
        },
      ].filter(isTruthy);
    } else {
      items = [
        {
          icon: TablerPhoto,
          label: `Choose ${aan(type)} ${type}`,
          perform: () => onPick(),
        },
      ];
    }

    isOpen = true;
    try {
      let selected = await dropdown({
        floaters,
        reference: document.body,
        items,
        position: mouse(),
      });

      selected?.perform();
    } finally {
      isOpen = false;
    }
  };

  let onDrop = ([file]: File[]) => {
    if (file) {
      let model = files.create.local({ file });
      onSelected(model);
    }
  };

  let drop = createFileDropModel({
    accept: getter(() => accept),
    multiple: false,
    onDrop,
  });

  let isBusy = $derived(isOpen || drop.isOver);
  let spoken = $derived([name, file?.name ?? `Select ${aan(type)} ${type}`].filter(isTruthy).join(': '));
</script>

<div class="file" {@attach fileDrop(drop)} style:--height={heightPx} bind:clientWidth>
  <button type="button" class="content" aria-label={spoken} aria-expanded={isOpen} {onclick}>
    {#if file}
      <Content {file} {variant} {isBusy} />
    {:else if drop.isOver}
      <Drop {type} />
    {:else}
      <Blank {type} />
    {/if}
  </button>
</div>

<style lang="scss">
  .file {
    user-select: none;
    width: 100%;
    border: 1px solid var(--tiny-border-color-1);
    border-radius: 3px;
    overflow: hidden;
    height: var(--height);
    display: flex;
    flex-direction: column;
    font-size: var(--tiny-font-size-small);
    position: relative;
    > .content {
      flex: 1;
      display: flex;
      flex-direction: column;
    }
  }
</style>
