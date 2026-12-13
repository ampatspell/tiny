<script lang="ts">
  import Node from './_node.svelte';
  import type { MarkdownTree } from './parse';

  // A tree `parse` gave, such as on the server: rendered with the components of `src/tiny/markdown.ts`
  let { tree }: { tree: MarkdownTree } = $props();
</script>

<Node node={tree} />
