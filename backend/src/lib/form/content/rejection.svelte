<script lang="ts">
  import Rejection from '../rejection.svelte';

  // Why the last save was rejected, if it was for `model`: an array field, one of its items, or a form's `Fields`.
  // Nothing otherwise. A field in the form shows its own
  let { model }: { model: { readonly rejection: string | undefined } | undefined } = $props();

  let rejection = $derived(model?.rejection);
</script>

{#if rejection}
  <Rejection label={rejection} />
{/if}
