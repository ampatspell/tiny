<script lang="ts">
  import { resolve } from '$app/paths';
</script>

<main style="font-family: system-ui, sans-serif; padding: 32px">
  <h1>Playground</h1>
  <p>A regular SvelteKit app with the kitbase admin embedded.</p>
  <ul>
    <!-- admin route ids are type-checked: the virtual routes are part of this app's generated types -->
    <li><a href={resolve('/_admin')}>/_admin</a></li>
    <li><a href={resolve('/_admin/about')}>/_admin/about</a></li>
    <li>
      <a href={resolve('/_admin/[...rest]', { rest: 'collections/posts' })}>/_admin/collections/posts</a> (catch-all)
    </li>
  </ul>
</main>
