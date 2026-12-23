<script lang="ts">
  import type { DocHeading } from '#lib/server/docs.js';

  // A doc's table of contents: its sections, and theirs
  let { headings }: { headings: DocHeading[] } = $props();

  let sections = $derived(headings.filter(({ level }) => level === 2 || level === 3));
</script>

{#if sections.length > 1}
  <nav class="contents" aria-label="On this page">
    <div class="title">On this page</div>
    {#each sections as { id, text, level } (id)}
      <a class="item" class:nested={level === 3} href="#{id}">{text}</a>
    {/each}
  </nav>
{/if}

<style lang="scss">
  .contents {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 25px 20px;
    font-size: var(--tiny-font-size-small);
    > .title {
      color: var(--tiny-faded-color-1);
    }
    > .item {
      text-decoration: none;
      overflow-wrap: anywhere;
      &.nested {
        padding-left: 12px;
      }
      &:hover {
        text-decoration: underline;
      }
    }
  }
</style>
