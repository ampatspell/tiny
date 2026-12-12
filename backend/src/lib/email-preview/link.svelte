<script module lang="ts">
  import type { Floaters } from '#lib/floating/floaters/model.svelte.js';
  import { basic } from '#lib/floating/position.js';
  import type { ReferenceElement } from '@floating-ui/dom';
  import Card from '#lib/card.svelte';
  import Items from '#lib/dropdown/basic/items.svelte';
  import TablerLink from '#lib/icons/tabler--link.svelte';

  const items = [
    { icon: TablerLink, label: 'Open in a new tab', open: true },
    { label: 'Copy link', open: false },
  ];

  type Item = (typeof items)[number];

  // Opens or copies the link, then closes
  const select = async (item: Item | undefined, href: string, resolve: (res: null) => void) => {
    if (item?.open) {
      window.open(href, '_blank', 'noopener');
    } else if (item) {
      await navigator.clipboard.writeText(href);
    }
    resolve(null);
  };

  /** What a link's floater is opened with: the link's `href`, and what it is placed by. */
  export type LinkOptions = {
    floaters: Floaters;
    reference: ReferenceElement;
    href: string;
  };

  /** Opens a floater at a link clicked in a preview: its URL, to open in a new tab or copy. */
  export const openLink = (request: LinkOptions) => {
    return request.floaters.open({
      snippet,
      request,
      reference: request.reference,
      position: basic(),
      close: null,
    });
  };
</script>

{#snippet snippet({ request, resolve }: { request: LinkOptions; resolve: (res: null) => void })}
  <Card variant="smaller" width="fit">
    <div class="href">{request.href}</div>
    <Items {items} selected={undefined} onSelect={(item) => select(item, request.href, resolve)} />
  </Card>
{/snippet}

<style lang="scss">
  .href {
    max-width: 320px;
    padding: 6px 10px;
    font-size: var(--tiny-font-size-small);
    color: var(--tiny-faded-color-1);
    overflow-wrap: anywhere;
    border-bottom: 1px solid var(--tiny-border-color-2);
  }
</style>
