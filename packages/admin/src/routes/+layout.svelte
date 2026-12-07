<script lang="ts">
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { adminHref } from '#lib/paths.ts';

  let { children }: { children: Snippet } = $props();

  const links = [
    { href: adminHref(), label: 'Dashboard' },
    { href: adminHref('about'), label: 'About' },
    { href: adminHref('collections/posts'), label: 'Posts', note: 'catch-all' },
    { href: adminHref('settings'), label: 'Settings', note: 'catch-all' },
  ];
</script>

<div class="kb-admin">
  <nav>
    <strong>kitbase</strong>
    {#each links as link (link.href)}
      <a href={link.href} aria-current={page.url.pathname === link.href ? 'page' : undefined}>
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
