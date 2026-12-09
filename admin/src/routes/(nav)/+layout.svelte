<script lang="ts">
  import Backend from '#lib/backend/backend.svelte';
  import { setBackend } from '#lib/backend/context.svelte.js';
  import { equals } from '#lib/backend/navigation/model.svelte.js';
  import { resources } from '#lib/resources/registry.js';
  import { routeFor } from '#lib/resources/routes.js';
  import Floaters from '#lib/floating/floaters/floaters.svelte';
  import { setFloaters } from '#lib/floating/floaters/model.svelte.js';
  import LucideCat from '#lib/icons/lucide--cat.svelte';
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import { resolveAdmin } from '#lib/paths.js';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  setBackend({
    items: [
      {
        name: 'Index',
        icon: TablerBalloon,
        route: resolveAdmin('/(nav)'),
        cmp: equals,
      },
      ...resources.map((resource) => ({
        name: resource.label,
        icon: resource.icon,
        route: routeFor(resource),
      })),
      {
        name: 'Dev',
        icon: LucideCat,
        route: resolveAdmin('/(nav)/dev'),
        cmp: equals,
      },
    ],
  });

  setFloaters();
</script>

<svelte:head>
  <title>Tiny backend</title>
</svelte:head>

<Backend>
  {@render children()}
</Backend>

<Floaters />
