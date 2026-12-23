<script lang="ts">
  import Rejection from '../rejection.svelte';

  let {
    model,
  }: {
    /**
     * What the last save may have been rejected for: an array field, one of its items, or a form's `Fields`. Nothing
     * shows if it wasn't. A field in the form shows its own.
     */
    model: { readonly rejection: string | undefined } | undefined;
  } = $props();

  let rejection = $derived(model?.rejection);
</script>

{#if rejection}
  <Rejection label={rejection} />
{/if}
