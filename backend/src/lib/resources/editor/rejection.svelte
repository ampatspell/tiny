<script lang="ts">
  import Rejection from '#lib/form/rejection.svelte';
  import type { ResourceEditor } from '#lib/resources/editor.svelte.js';

  // Why it couldn't be saved or deleted, if that isn't about a field, on one line in its screen's header
  let { editor }: { editor: ResourceEditor } = $props();

  let rejection = $derived(editor.fields.rejection);
</script>

{#if rejection}
  <div class="rejection">
    <Rejection label={rejection} isTruncated />
  </div>
{/if}

<style lang="scss">
  .rejection {
    /* All that the title and the buttons leave, right after the title, which is cut off only to leave it this much */
    flex: 1;
    width: 0;
    min-width: clamp(60px, 15vw, 200px);
  }
</style>
