<script lang="ts">
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { version } from '@ampatspell/tiny/package.json';
  import { REPOSITORY } from './repository';

  let isDocs = $derived(page.route.id?.startsWith('/(site)/docs'));
  let isApi = $derived(page.route.id?.startsWith('/(site)/api'));
  let isChangelog = $derived(page.route.id === '/(site)/changelog');
</script>

<header class="header">
  <a class="name" href={resolve('/(site)')}>tiny</a>
  <span class="version">{version}</span>
  <nav class="links" aria-label="Site">
    <a class={{ current: isDocs }} href={resolve('/(site)/docs')}>Docs</a>
    <a class={{ current: isApi }} href={resolve('/(site)/api')}>API</a>
    <a class={{ current: isChangelog }} href={resolve('/(site)/changelog')}>Changelog</a>
    <a href={REPOSITORY} rel="external">GitHub</a>
  </nav>
</header>

<style lang="scss">
  .header {
    position: sticky;
    top: 0;
    z-index: 1;
    height: var(--site-header-height);
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 8px;
    padding: 0 20px;
    background: var(--tiny-background-color);
    border-bottom: 1px solid var(--tiny-border-color);
    > .name {
      font-weight: 700;
      text-decoration: none;
    }
    > .version {
      font-size: var(--tiny-font-size-small);
      color: var(--tiny-faded-color);
    }
    > .links {
      flex: 1;
      display: flex;
      flex-direction: row;
      justify-content: flex-end;
      gap: 15px;
      > a {
        text-decoration: none;
        &:hover,
        &.current {
          text-decoration: underline;
          text-decoration-color: var(--tiny-accent-color);
          text-decoration-thickness: 2px;
          text-underline-offset: 5px;
        }
      }
    }
  }
</style>
