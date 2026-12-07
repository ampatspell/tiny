<!-- Debug panel: where we are, both in the host app and inside the admin. -->
<script lang="ts">
  import { page } from '$app/state';
  import { adminBase } from './paths.ts';
</script>

<dl>
  <dt>Full path</dt>
  <dd><code>{page.url.pathname}</code></dd>
  <dt>Admin base</dt>
  <dd><code>{adminBase || '/'}</code></dd>
  <dt>Route id</dt>
  <dd><code>{page.route.id}</code></dd>
  {#if page.params.rest !== undefined}
    <dt>Rest</dt>
    <dd><code>{page.params.rest || '(empty)'}</code></dd>
  {/if}
</dl>

<style>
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
</style>
