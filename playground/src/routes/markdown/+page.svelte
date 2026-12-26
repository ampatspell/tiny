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
  <div class="variants" role="group" aria-label="Variant">
    {#each variants as name (name)}
      <button
        type="button"
        class="variant"
        class:selected={name === variant}
        aria-pressed={name === variant}
        onclick={() => {
          variant = name;
        }}
      >
        {name}
      </button>
    {/each}
  </div>
  <Markdown {source} {variant} />
</div>

<style lang="scss">
  .page {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding: 30px 20px;
    > .variants {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 30px;
      > .variant {
        appearance: none;
        padding: 4px 8px;
        border: 1px solid rgb(0 0 0 / 0.12);
        border-radius: 6px;
        background: none;
        color: rgb(0 0 0 / 0.6);
        font-size: 12px;
        font-weight: 600;
        cursor: pointer;
        &.selected {
          border-color: transparent;
          background: rgb(0 0 0 / 0.8);
          color: #fff;
        }
      }
    }
  }
</style>
