<script lang="ts">
  import Layout from './layout.svelte';

  /** The __name__ email: whom it is for. */
  let { name }: { name: string } = $props();
</script>

<Layout subject="__Name__">
  <p class="text">Hi {name}</p>
</Layout>

<style lang="scss">
  .text {
    margin: 0;
  }
</style>
