<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';
  import { source, variants } from '#lib/markdown-sample.js';

  // The sample in the admin: its styles and theme are the same in each variant, picked in the header, only the components
  // differ. `/markdown` has it as the app renders it
  let variant = $state<Tiny.MarkdownVariant>('default');
</script>

<Page label="Markdown">
  {#snippet accessories()}
    {#each variants as name (name)}
      <Button
        label={name}
        size="small"
        variant={name === variant ? 'regular' : 'light'}
        onClick={() => {
          variant = name;
        }}
      />
    {/each}
  {/snippet}
  <div class="markdown-page">
    <Markdown {source} {variant} />
  </div>
</Page>

<style lang="scss">
  .markdown-page {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
    padding: 30px 20px;
    font-size: var(--tiny-font-size-medium);
    user-select: text;
  }
</style>
