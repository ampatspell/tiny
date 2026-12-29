<script lang="ts">
  import Tree from '@ampatspell/tiny/markdown/tree.svelte';
  import type { ChangelogEntry } from '#lib/server/changelog.js';
  import { REPOSITORY } from '#lib/site/repository.js';

  let { entry }: { entry: ChangelogEntry } = $props();
</script>

<div class="entry">
  <div class="details">
    <span>{entry.packages.join(', ')}</span>
    {#if entry.commit}
      <a class="commit" rel="external" href="{REPOSITORY}/commit/{entry.commit}">{entry.commit}</a>
    {/if}
  </div>
  <Tree tree={entry.tree} />
</div>

<style lang="scss">
  .entry {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 15px 0;
    border-bottom: 1px solid var(--tiny-faded-border-color);
    > .details {
      display: flex;
      flex-direction: row;
      justify-content: space-between;
      gap: 20px;
      font-size: var(--tiny-font-size-small);
      color: var(--tiny-faded-color);
      > .commit {
        text-decoration: none;
        &:hover {
          text-decoration: underline;
        }
      }
    }
  }
</style>
