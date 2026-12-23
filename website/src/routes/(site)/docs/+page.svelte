<script lang="ts">
  import { getDocsLinks } from '#lib/docs/links.js';
  import Overview from '#lib/site/overview.svelte';
</script>

<svelte:head>
  <title>Docs · tiny</title>
  <meta name="description" content="tiny's docs: what an app defines, and what each package does" />
</svelte:head>

<Overview title="Docs" groups={getDocsLinks()} />
