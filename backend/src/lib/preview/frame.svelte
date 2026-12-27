<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Input from '#lib/input.svelte';
  import TablerArrowLeft from '#lib/icons/tabler--arrow-left.svelte';
  import TablerArrowRight from '#lib/icons/tabler--arrow-right.svelte';
  import TablerLink from '#lib/icons/tabler--link.svelte';
  import TablerLinkOff from '#lib/icons/tabler--link-off.svelte';
  import TablerRefresh from '#lib/icons/tabler--refresh.svelte';
  import TablerX from '#lib/icons/tabler--x.svelte';
  import type { Component } from 'svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import { usePreview, usePreviewFrame } from './model.svelte.ts';

  const preview = usePreview();
  const frame = usePreviewFrame(preview);

  let sidebar = $derived(preview.sidebar);
  let isResizing = $derived(sidebar.isResizing);
  let isCompact = $derived(sidebar.isCompact);
  let path = $derived(frame.path);
  let canGoBack = $derived(frame.canGoBack);
  let canGoForward = $derived(frame.canGoForward);
  let isFollowing = $derived(preview.isFollowing);
  let follow = $derived.by(() => {
    if (isFollowing) {
      return {
        icon: TablerLink,
        label: 'Following the backend',
      };
    } else {
      return {
        icon: TablerLinkOff,
        label: 'Follow the backend',
      };
    }
  });
</script>

{#snippet action(label: string, icon: Component, onClick: () => void, isDisabled = false)}
  <Button {label} variant="link" {onClick} {isDisabled}>
    <Icon {icon} />
  </Button>
{/snippet}

<div class={['frame', { resizing: isResizing }]}>
  <div class="header">
    {@render action('Back', TablerArrowLeft, frame.back, !canGoBack)}
    {@render action('Forward', TablerArrowRight, frame.forward, !canGoForward)}
    {@render action('Reload', TablerRefresh, frame.reload)}
    <Tooltip label={follow.label}>
      {@render action(follow.label, follow.icon, preview.toggleFollowing)}
    </Tooltip>
    <div class="path">
      <Input aria={{ 'aria-label': 'Path' }} value={path} onEnter={frame.navigate} variant="borderless" />
    </div>
    <!-- Over the whole page, header included, with no navigation bar beside it to close it from -->
    {#if isCompact}
      {@render action('Close preview', TablerX, sidebar.close)}
    {/if}
  </div>
  <iframe bind:this={frame.iframe} src={frame.src} title="Public" onload={frame.onLoad}></iframe>
</div>

<style lang="scss">
  .frame {
    flex: 1;
    display: flex;
    flex-direction: column;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid var(--tiny-faded-border-color);
    > .header {
      height: 29px;
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 8px;
      padding: 0 8px;
      > .path {
        flex: 1;
        min-width: 0;
        display: flex;
      }
    }
    > iframe {
      flex: 1;
      width: 100%;
      border: none;
    }
    &.resizing > iframe {
      pointer-events: none;
    }
  }
</style>
