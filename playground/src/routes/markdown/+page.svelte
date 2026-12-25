<script lang="ts">
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { source, variants } from '#lib/markdown-sample.js';

  // The sample as the app renders it, in each variant's components, styles and theme: `/_admin/markdown` has the admin's
  let variant = $state<Tiny.MarkdownVariant>('default');
</script>

<svelte:head>
  <title>Markdown</title>
</svelte:head>

<div class="page">
  <select bind:value={variant} aria-label="Variant">
    {#each variants as name (name)}
      <option value={name}>{name}</option>
    {/each}
  </select>
  <Markdown {source} {variant} />
</div>

<style lang="scss">
  .page {
    max-width: 720px;
    margin: 0 auto;
    padding: 30px 20px;
    > select {
      margin-bottom: 20px;
    }
  }
</style>
