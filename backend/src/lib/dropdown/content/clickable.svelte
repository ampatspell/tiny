<script lang="ts">
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import { basic } from '#lib/floating/position.js';
  import type { ComputePositionConfig } from '@floating-ui/dom';
  import type { Snippet } from 'svelte';

  let {
    position,
    content,
    children,
  }: {
    /** Where it opens, beside `children`. Below them without one. */
    position?: ComputePositionConfig;
    /** What's in the popup, such as a `Card`, given `close` to close it. */
    content: Snippet<[{ close: () => void; isOpen: boolean }]>;
    /** What it opens beside, such as a button, given `open` to open it. */
    children: Snippet<[{ open: () => Promise<void>; isOpen: boolean }]>;
  } = $props();

  let floaters = useFloaters();
  let reference = $state<HTMLDivElement>();
  let isOpen = $state(false);

  let open = async () => {
    isOpen = true;
    try {
      await floaters.open({
        reference,
        position:
          position ??
          basic({
            offset: {
              crossAxis: -4,
              mainAxis: 3,
            },
          }),
        request: null,
        snippet,
        close: null,
      }).response;
    } finally {
      isOpen = false;
    }
  };
</script>

{#snippet snippet({ close }: { close: () => void })}
  {@render content({ close, isOpen })}
{/snippet}

<div bind:this={reference}>
  {@render children({ open, isOpen })}
</div>
