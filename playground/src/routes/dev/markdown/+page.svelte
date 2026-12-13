<script lang="ts">
  import Markdown from '@ampatspell/tiny/markdown/markdown.svelte';
  import { formatMarkdown } from '@ampatspell/tiny/markdown/format';

  // Markdown with the components of `src/tiny/markdown.ts`, as it's typed
  let source = $state(
    [
      '# Markdown',
      '',
      'Inline: <Duck name="Zeeba" />, <Duck loud>a **loud** quack</Duck>, then a comma.',
      '',
      '<Note kind="warning">',
      '',
      'A block, with *markdown*, ~~no~~ a <Duck />, and ~5 to ~10 quacks.',
      '',
      '- one',
      '- two',
      '',
      '</Note>',
      '',
      '<Unknown />',
    ].join('\n'),
  );

  let isFormatting = $state(false);

  const format = async () => {
    isFormatting = true;
    try {
      source = await formatMarkdown(source);
    } finally {
      isFormatting = false;
    }
  };
</script>

<div class="page">
  <div class="editor">
    <button disabled={isFormatting} onclick={format}>Format</button>
    <textarea class="source" bind:value={source}></textarea>
  </div>
  <div class="preview">
    <Markdown {source} />
  </div>
</div>

<style lang="scss">
  .page {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    padding: 20px;
    min-height: 100vh;
    > .editor {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 10px;
      > .source {
        flex: 1;
        align-self: stretch;
        font-family: monospace;
        font-size: 14px;
        padding: 10px;
      }
    }
  }
</style>
