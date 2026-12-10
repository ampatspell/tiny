<script lang="ts">
  import Placeholder from '#lib/placeholder.svelte';
  import { useSidebars } from '#lib/sidebar/model.svelte.js';
  import { resourceFor } from './registry';
  import Single from './single/page.svelte';

  let { resource: name }: { resource: string } = $props();

  let resource = $derived(resourceFor(name));
  let isList = $derived(resource.kind === 'list');
  let icon = $derived(resource.icon);
  let label = $derived(resource.label);

  // Nothing chosen yet: on a narrow screen the list takes the placeholder's place
  let sidebars = useSidebars();
  let all = $derived(sidebars?.all ?? []);

  $effect(() => {
    if (isList) {
      const unpins = all.map((sidebar) => sidebar.pin());
      return () => {
        unpins.forEach((unpin) => unpin());
      };
    }
  });
</script>

{#if isList}
  <Placeholder {icon} {label} />
{:else}
  <Single resource={name} />
{/if}
