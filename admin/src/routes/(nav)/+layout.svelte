<script lang="ts">
  import Backend from '#lib/backend/backend.svelte';
  import { setBackend } from '#lib/backend/context.svelte.ts';
  import { equals } from '#lib/backend/navigation/model.svelte.ts';
  import { entities } from '#lib/entities/registry.ts';
  import Floaters from '#lib/floating/floaters/floaters.svelte';
  import { setFloaters } from '#lib/floating/floaters/model.svelte.ts';
  import TablerBalloon from '#lib/icons/tabler--balloon.svelte';
  import { resolve } from '$app/paths';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  setBackend({
    items: [
      {
        name: 'Index',
        icon: TablerBalloon,
        route: resolve('/(nav)'),
        cmp: equals,
      },
      ...entities.map((entity) => ({
        name: entity.label,
        icon: entity.icon,
        route: resolve('/(nav)/[entity]', { entity: entity.table }),
      })),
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
