<script lang="ts">
  import type { Nodes } from 'hast';
  import Node from './_node.svelte';
  import MarkdownError from './_error.svelte';
  import { attributes, resolve } from './_render';
  import { getVariant } from './_context';

  // Rendered without whitespace of its own between nodes: an inline component sits in its text as markdown writes it
  let { node }: { node: Nodes } = $props();

  // Given to each component, beside its props
  const variant = $derived(getVariant()());
</script>

{#snippet content(children: Nodes[])}
  {#each children as child, index (index)}<Node node={child} />{/each}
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
  {@const resolved = resolve(node)}
  {#if resolved.error}
    <MarkdownError message={resolved.error} />
  {:else if resolved.component}
    {@const Component = resolved.component}
    {#if node.children.length}
      <Component {...resolved.props} {variant}>{@render content(node.children)}</Component>
    {:else}
      <Component {...resolved.props} {variant} />
    {/if}
  {:else}
    {@render content(node.children)}
  {/if}
{/if}
