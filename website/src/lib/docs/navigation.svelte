<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { groups } from './docs';
</script>

<nav class="navigation" aria-label="Docs">
  {#each groups as group (group.title)}
    <div class="group">
      <div class="title">{group.title}</div>
      {#each group.docs as doc (doc.name)}
        {@const isCurrent = page.params.name === doc.name}
        <a
          class="item"
          class:current={isCurrent}
          href={resolve('/(site)/docs/[name=doc]', { name: doc.name })}
          aria-current={isCurrent ? 'page' : undefined}
        >
          {doc.title}
        </a>
      {/each}
    </div>
  {/each}
</nav>

<style lang="scss">
  .navigation {
    display: flex;
    flex-direction: column;
    gap: 20px;
    padding: 20px 0;
    > .group {
      display: flex;
      flex-direction: column;
      > .title {
        padding: 5px 20px;
        font-size: var(--tiny-font-size-small);
        color: var(--tiny-faded-color-1);
      }
      > .item {
        padding: 5px 20px;
        text-decoration: none;
        transition: 0.15s ease-in-out background-color;
        &:hover {
          background: var(--tiny-selected-background-color-1);
        }
        &.current {
          background: var(--tiny-selected-background-color-1);
          font-weight: 700;
        }
      }
    }
  }
</style>
