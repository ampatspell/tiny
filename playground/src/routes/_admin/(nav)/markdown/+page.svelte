<script lang="ts">
  import Theme from '@ampatspell/tiny/button/specific/theme.svelte';
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';
  import { source } from '#lib/markdown-sample.js';

  // The sample in the admin's styles, its code in the light or the dark theme of `src/tiny/theme.ts`. `/markdown` has it in
  // the app's
</script>

<Page label="Markdown">
  {#snippet accessories()}
    <Theme />
  {/snippet}
  <div class="markdown-page">
    <Markdown {source} />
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
