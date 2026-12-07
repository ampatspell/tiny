<script lang="ts">
  import RouteInfo from '#lib/RouteInfo.svelte';
  import { getServerInfo, ping } from './about.remote.ts';
</script>

<h1>About</h1>
<p>kitbase admin — a regular SvelteKit route, mirrored into the host app by <code>@kitbase/vite</code>.</p>
<RouteInfo />

<section>
  <h2>Server <small>via remote function</small></h2>

  <!-- No `pending` snippet: SSR then awaits the query and renders the data (with one,
       the server would render the pending snippet and the client would fetch). -->
  <svelte:boundary>
    {@const info = await getServerInfo()}
    <dl>
      <dt>Node</dt>
      <dd><code>{info.node}</code></dd>
      <dt>Platform</dt>
      <dd><code>{info.platform}</code></dd>
      <dt>Uptime</dt>
      <dd>{info.uptime}s</dd>
      <dt>Server time</dt>
      <dd>{info.time}</dd>
      <dt>Pings</dt>
      <dd>{info.pings}</dd>
    </dl>

    {#snippet failed(error, reset)}
      <p class="error">Failed to load: {(error as Error)?.message ?? error}</p>
      <button onclick={reset}>Retry</button>
    {/snippet}
  </svelte:boundary>

  <button onclick={() => ping()} disabled={ping.pending > 0}>
    {ping.pending > 0 ? 'Pinging…' : 'Ping server'}
  </button>
  <button onclick={() => getServerInfo().refresh()}>Refresh</button>
</section>

<style>
  section {
    margin-top: 32px;
  }
  small {
    color: #8e8e93;
    font-weight: normal;
    font-size: 13px;
  }
  dl {
    display: grid;
    grid-template-columns: max-content 1fr;
    gap: 8px 16px;
  }
  dt {
    color: #6e6e73;
  }
  dd {
    margin: 0;
  }
  .error {
    color: #c0392b;
  }
  .muted {
    color: #8e8e93;
  }
</style>
