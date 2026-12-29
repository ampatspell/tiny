<script lang="ts">
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { source } from '#lib/markdown-sample.js';

  // The sample in the app's styles: `/_admin/markdown` has it in the admin's
</script>

<svelte:head>
  <title>Markdown</title>
</svelte:head>

<div class="page">
  <Markdown {source} />
</div>

<style lang="scss">
  .page {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding: 30px 20px;
  }
</style>
