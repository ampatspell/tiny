<script module lang="ts">
  import type { Floaters } from '#lib/floating/floaters/model.svelte.js';
  import { basic } from '#lib/floating/position.js';
  import type { ListResource } from '../../define';
  import Content from './content.svelte';

  export type CreateOptions = {
    floaters: Floaters;
    /** Where the floater opens: the "Add new" button. */
    reference: HTMLElement;
    /** The resource whose new item it creates, from its `edit.defaults`. */
    resource: ListResource;
  };

  /** Edits a new item in a floater and creates it: its id, or `undefined` if the floater was closed. */
  export const create = async (request: CreateOptions) => {
    const id = await request.floaters.open<CreateOptions, string | null>({
      snippet,
      request,
      reference: request.reference,
      position: basic({
        placement: 'bottom-start',
      }),
      close: null,
    }).response;

    return id ?? undefined;
  };
</script>

{#snippet snippet({
  request,
  resolve,
  close,
}: {
  request: CreateOptions;
  resolve: (id: string) => void;
  close: () => void;
})}
  <Content resource={request.resource} onCreated={resolve} onCancel={close} />
{/snippet}
