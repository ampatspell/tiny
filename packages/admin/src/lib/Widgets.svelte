<!-- Renders host-app widgets discovered by @kitbase/vite (`<dir>/widgets/*.svelte`). -->
<script lang="ts">
  import { widgets } from 'virtual:kitbase/client';

  const entries = Object.entries(widgets).map(([path, load]) => ({
    name: path
      .split('/')
      .pop()!
      .replace(/\.svelte$/, ''),
    load,
  }));
</script>

<section>
  <h2>Widgets</h2>
  {#each entries as w (w.name)}
    <article>
      <header>{w.name}</header>
      {#await w.load() then mod}
        <mod.default />
      {/await}
    </article>
  {:else}
    <p class="empty">No widgets registered.</p>
  {/each}
</section>

<style>
  section {
    margin-top: 32px;
  }
  article {
    border: 1px solid #e2e2e6;
    border-radius: 8px;
    padding: 12px 16px;
    margin-bottom: 12px;
  }
  header {
    font-size: 12px;
    color: #6e6e73;
    margin-bottom: 8px;
  }
  .empty {
    color: #6e6e73;
  }
</style>
