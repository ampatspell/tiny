<script lang="ts">
  import { page } from '$app/state';
  import Frame from './frame.svelte';
  import { usePreview } from './model.svelte.ts';

  let preview = usePreview();
  let isVisible = $derived(!page.error && preview.sidebar.isOpen);
</script>

{#if isVisible}
  <div class="preview">
    <Frame />
  </div>
{/if}

<style lang="scss">
  .preview {
    flex: 1;
    display: flex;
    flex-direction: column;
    padding: 5px;
  }
</style>
