<script lang="ts">
  import { resolve } from '$app/paths';
  import { groups } from '#lib/docs/docs.js';
</script>

<svelte:head>
  <title>Docs · tiny</title>
  <meta name="description" content="tiny's docs: what an app defines, and what each package does" />
</svelte:head>

<div class="overview">
  <h1>Docs</h1>
  {#each groups as group (group.title)}
    <section class="group">
      <h2>{group.title}</h2>
      {#each group.docs as doc (doc.name)}
        <a class="doc" href={resolve('/(site)/docs/[name=doc]', { name: doc.name })}>
          <span class="title">{doc.title}</span>
          <span class="description">{doc.description}</span>
        </a>
      {/each}
    </section>
  {/each}
</div>

<style lang="scss">
  .overview {
    max-width: 760px;
    padding: 25px 20px 80px;
    display: flex;
    flex-direction: column;
    gap: 30px;
    > .group {
      display: flex;
      flex-direction: column;
      > h2 {
        padding-bottom: 10px;
        font-size: 1.25em;
        border-bottom: 1px solid var(--tiny-border-color-1);
      }
      > .doc {
        flex-direction: column;
        gap: 2px;
        padding: 10px;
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
