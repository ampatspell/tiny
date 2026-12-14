<script lang="ts">
  import type { Component } from 'svelte';
  import { dashboard } from 'virtual:tiny/dashboard';
  import Placeholder from './placeholder.svelte';

  // The admin's dashboard: the app's `src/tiny/dashboard.svelte`, or the placeholder without one
  const AppDashboard = dashboard as Component | undefined;
</script>

{#if AppDashboard}
  <AppDashboard />
{:else}
  <Placeholder />
{/if}
