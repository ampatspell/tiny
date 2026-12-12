<script lang="ts">
  import { useGuard } from '#lib/auth/guard/model.svelte.js';
  import Backend from '#lib/backend/backend.svelte';
  import { setBackend } from '#lib/backend/context.svelte.js';
  import { equals } from '#lib/backend/navigation/model.svelte.js';
  import { visibleResources } from '#lib/resources/registry.js';
  import { routeFor } from '#lib/resources/routes.js';
  import { setResources } from '#lib/resources/context.svelte.js';
  import Floaters from '#lib/floating/floaters/floaters.svelte';
  import { setFloaters } from '#lib/floating/floaters/model.svelte.js';
  import TablerCloud from '#lib/icons/tabler--cloud.svelte';
  import TablerLayoutDashboard from '#lib/icons/tabler--layout-dashboard.svelte';
  import TablerMail from '#lib/icons/tabler--mail.svelte';
  import type { NavigationItemOptions } from '#lib/backend/navigation/model.svelte.js';
  import { resolve } from '$app/paths';
  import { getter } from '#lib/utils/options.svelte.js';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();

  let guard = useGuard();

  const all: NavigationItemOptions[] = [
    {
      name: 'Public',
      icon: TablerCloud,
      route: resolve('/'),
      cmp: equals,
    },
    {
      name: 'Dashboard',
      icon: TablerLayoutDashboard,
      route: resolve('/_admin/(nav)'),
      cmp: equals,
    },
    ...visibleResources.map((resource) => ({
      name: resource.label,
      icon: resource.icon,
      route: routeFor(resource),
    })),
    {
      name: 'Emails',
      icon: TablerMail,
      route: resolve('/_admin/(nav)/emails'),
    },
  ];

  // Only those the signed-in user may see
  let items = $derived(all.filter((item) => guard.canAccess(item.route)));

  setResources();
  setBackend({
    items: getter(() => items),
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
