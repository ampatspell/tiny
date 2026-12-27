<script lang="ts">
  import type { Nodes } from 'hast';
  import Node from './_node.svelte';
  import MarkdownError from './_error.svelte';
  import { attributes, resolve } from './_render';
  import type { MarkdownDefinition } from './define';

  // Rendered without whitespace of its own between nodes: an inline component sits in its text as markdown writes it.
  // `components` are its variant's
  let { node, components }: { node: Nodes; components: MarkdownDefinition['components'] } = $props();
</script>

{#snippet content(children: Nodes[])}
  {#each children as child, index (index)}<Node node={child} {components} />{/each}
{/snippet}

{#if node.type === 'root'}
  {@render content(node.children)}
{:else if node.type === 'text'}
  {node.value}
{:else if node.type === 'element'}
  {#if node.children.length}
    <svelte:element this={node.tagName} {...attributes(node.properties)}>
      {@render content(node.children)}
    </svelte:element>
  {:else}
    <svelte:element this={node.tagName} {...attributes(node.properties)} />
  {/if}
{:else if node.type === 'mdxJsxFlowElement' || node.type === 'mdxJsxTextElement'}
  {const resolved = $derived(resolve(node, components))}
  {#if resolved.error}
    <MarkdownError message={resolved.error} />
  {:else if resolved.component}
    {const Component = $derived(resolved.component)}
    {#if node.children.length}
      <Component {...resolved.props}>{@render content(node.children)}</Component>
    {:else}
      <Component {...resolved.props} />
    {/if}
  {:else}
    {@render content(node.children)}
  {/if}
{/if}
