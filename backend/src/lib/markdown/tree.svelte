<script lang="ts">
  import Node from './_node.svelte';
  import type { MarkdownTree } from './parse';
  import { setVariant } from './_context';
  import { isBackend } from '../backend/_context';

  // A tree `parse` gave, such as on the server: rendered with the components of `src/tiny/markdown.ts`, in `.markdown`
  // for its styles, or in the admin in `.tiny-markdown`, which an app's `.markdown` rules don't reach. It renders in the
  // variant it was parsed in, `default` for a tree without one
  let { tree }: { tree: MarkdownTree } = $props();

  setVariant(() => tree.data?.variant ?? 'default');
</script>

<div class={isBackend() ? 'tiny-markdown' : 'markdown'}>
  <Node node={tree} />
</div>
