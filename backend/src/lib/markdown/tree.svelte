<script lang="ts">
  import Node from './_node.svelte';
  import type { MarkdownTree } from './parse';
  import { isBackend } from '../backend/_context';

  // In `.markdown` for its styles, or in the admin in `.tiny-markdown`, which an app's `.markdown` rules don't reach
  let {
    tree,
  }: {
    /** What `parse` gave, such as on the server. It's rendered with the components of `src/tiny/markdown.ts`. */
    tree: MarkdownTree;
  } = $props();
</script>

<div class={isBackend() ? 'tiny-markdown' : 'markdown'}>
  <Node node={tree} />
</div>
