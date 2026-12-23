<script lang="ts">
  import { getApiLinks } from '#lib/api/links.js';
  import Overview from '#lib/site/overview.svelte';
</script>

<svelte:head>
  <title>API · tiny</title>
  <meta
    name="description"
    content="The modules an app imports from tiny: their functions, classes, components and types"
  />
</svelte:head>

<Overview title="API" groups={getApiLinks()}>
  <p>The modules an app imports, from @ampatspell/tiny and its other packages.</p>
</Overview>
