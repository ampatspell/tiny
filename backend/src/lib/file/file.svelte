<script lang="ts">
  import type { AriaAttributes } from 'svelte/elements';
  import { fileDrop, createFileDropModel } from '../file-drop.svelte.ts';
  import { files, type LocalFile, type UniversalFile } from '../files.svelte.ts';
  import { useFloaters } from '../floating/floaters/model.svelte.ts';
  import { dropdown, type DropdownItem } from '../floating/layout/dropdown.svelte';
  import { basic, mouse } from '../floating/position';
  import TablerCircleX from '../icons/tabler--circle-x.svelte';
  import TablerPhoto from '../icons/tabler--photo.svelte';
  import { isTruthy } from '../utils/array';
  import { round } from '../utils/number';
  import { getter } from '../utils/options.ts';
  import { labelOf } from '../utils/aria';
  import { aan, withValue } from '../utils/string';
  import { px } from '../utils/style';
  import { isAcceptingImages, run } from '../utils/utils';
  import Blank from './blank.svelte';
  import Content from './content.svelte';
  import Drop from './drop.svelte';

  let {
    aria,
    accept = [],
    file,
    variant,
    isRequired = false,
    onSelected,
  }: {
    // For screen readers, such as a field's error; its name, such as a field's label, is read with the value
    aria?: AriaAttributes;
    accept?: string[];
    file: UniversalFile | undefined;
    isRequired?: boolean;
    variant: Tiny.Thumbnail;

    onSelected: (model: LocalFile | undefined) => void;
  } = $props();

  let isImage = $derived(isAcceptingImages(accept));
  let type = $derived(isImage ? 'image' : 'file');
  let name = $derived(withValue(labelOf(aria), file?.name ?? `Select ${aan(type)} ${type}`));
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

  const onclick = async ({ currentTarget, detail }: MouseEvent & { currentTarget: HTMLElement }) => {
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

    // Pressed with the keyboard, which counts no clicks, it opens by the field: the mouse can be anywhere
    let place = run(() => {
      if (detail === 0) {
        return { reference: currentTarget, position: basic() };
      }
      return { reference: document.body, position: mouse() };
    });

    isOpen = true;
    try {
      let selected = await dropdown({
        floaters,
        items,
        ...place,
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
</script>

<button
  type="button"
  class="file"
  style:--height={heightPx}
  {...aria}
  aria-label={name}
  aria-expanded={isOpen}
  {onclick}
  {@attach fileDrop(drop)}
  bind:clientWidth
>
  {#if file}
    <Content {file} {variant} {isBusy} />
  {:else if drop.isOver}
    <Drop {type} />
  {:else}
    <Blank {type} />
  {/if}
</button>

<style lang="scss">
  .file {
    user-select: none;
    width: 100%;
    border: 1px solid var(--tiny-border-color);
    background: var(--tiny-input-background-color);
    border-radius: 3px;
    overflow: hidden;
    height: var(--height);
    display: flex;
    flex-direction: column;
    font-size: var(--tiny-font-size-small);
    position: relative;
  }
</style>
