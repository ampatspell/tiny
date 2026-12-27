<script lang="ts">
  import { resolve } from '$app/paths';
  import type { Snippet } from 'svelte';

  // A link to a doc, by its name, that looks like a button
  let { doc, children }: { doc: string; children?: Snippet } = $props();
</script>

<a class="button" href={resolve('/(site)/docs/[name=doc]', { name: doc })}>{@render children?.()}</a>

<style lang="scss">
  .button {
    display: block;
    width: fit-content;
    margin: 20px 0;
    padding: 8px 14px;
    border-radius: 4px;
    font-weight: 700;
    text-decoration: none;
    background: var(--tiny-color);
    color: var(--tiny-background-color);
  }
</style>
