<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { PageGroup } from './links';

  // A section's first page: its pages, each with what it covers. `children` go under its title
  let { title, groups, children }: { title: string; groups: PageGroup[]; children?: Snippet } = $props();
</script>

<div class="overview">
  <h1>{title}</h1>
  {@render children?.()}
  {#each groups as group (group.title)}
    <section class="group">
      <h2>{group.title}</h2>
      {#each group.links as { name, title, description, href } (name)}
        <a class="link" {href}>
          <span class="title">{title}</span>
          <span class="description">{description}</span>
        </a>
      {/each}
    </section>
  {/each}
</div>

<style lang="scss">
  .overview {
    max-width: 1024px;
    padding: 25px 20px 80px;
    display: flex;
    flex-direction: column;
    gap: 30px;
    > .group {
      display: flex;
      flex-direction: column;
      > h2 {
        padding: 0 20px 10px 20px;
        font-size: 1.25em;
        margin: 0 -20px;
        border-bottom: 1px solid var(--tiny-border-color-1);
      }
      > .link {
        flex-direction: column;
        gap: 2px;
        margin: 0 -20px;
        padding: 10px 20px;
        text-decoration: none;
        border-bottom: 1px solid var(--tiny-border-color-2);
        transition: 0.15s ease-in-out background-color;
        &:hover {
          background: var(--tiny-selected-background-color-1);
        }
        > .title {
          font-weight: 700;
        }
      }
    }
  }
</style>
