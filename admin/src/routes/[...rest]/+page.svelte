<!-- Catch-all: every admin path without its own route. -->
<script lang="ts">
  import RouteInfo from '#lib/RouteInfo.svelte';
</script>

<h1>Admin</h1>
<p>No dedicated route for this path; handled by the <code>[...rest]</code> catch-all.</p>
<RouteInfo />
