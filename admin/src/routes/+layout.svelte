<script lang="ts">
  import type { Snippet } from 'svelte';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';

  let { children }: { children: Snippet } = $props();

  // Route ids are the admin's own; when embedded, the plugin's `$app/paths` prefixes the mount point.
  const links = [
    { href: resolve('/'), label: 'Dashboard' },
    { href: resolve('/about'), label: 'About' },
    { href: resolve('/[...rest]', { rest: 'collections/posts' }), label: 'Posts', note: 'catch-all' },
    { href: resolve('/[...rest]', { rest: 'settings' }), label: 'Settings', note: 'catch-all' },
  ];

  // During SSR `resolve()` returns relative hrefs (`./about`), so compare resolved pathnames.
  const isCurrent = (href: string) => new URL(href, page.url.href).pathname === page.url.pathname;
</script>

<div class="kb-admin">
  <nav>
    <strong>kitbase</strong>
    {#each links as link (link.href)}
      <a href={link.href} aria-current={isCurrent(link.href) ? 'page' : undefined}>
        {link.label}
        {#if link.note}<small>{link.note}</small>{/if}
      </a>
    {/each}
  </nav>

  <main>
    {@render children()}
  </main>
</div>

<style>
  .kb-admin {
    display: grid;
    grid-template-columns: 200px 1fr;
    min-height: 100vh;
    font-family: system-ui, sans-serif;
    color: #1d1d1f;
  }
  nav {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 16px;
    background: #f4f4f6;
    border-right: 1px solid #e2e2e6;
  }
  nav strong {
    margin-bottom: 12px;
  }
  nav a {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    padding: 6px 8px;
    border-radius: 6px;
    color: inherit;
    text-decoration: none;
  }
  nav a[aria-current='page'] {
    background: #e2e2ea;
    font-weight: 600;
  }
  small {
    color: #8e8e93;
    font-weight: normal;
    font-size: 11px;
  }
  main {
    padding: 24px 32px;
  }
</style>
