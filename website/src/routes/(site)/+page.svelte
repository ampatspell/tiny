<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<svelte:head>
  <title>tiny</title>
  <meta name="description" content="A small, PocketBase-style backend that lives inside a SvelteKit app" />
</svelte:head>

<main class="page">
  <h1>tiny</h1>
  <p>A small, PocketBase-style backend that lives inside a SvelteKit app.</p>
  <p><a href={resolve('/(site)/docs')}>Read the docs</a></p>
</main>

<style lang="scss">
  .page {
    padding: 80px 20px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 15px;
    text-align: center;
  }
</style>
