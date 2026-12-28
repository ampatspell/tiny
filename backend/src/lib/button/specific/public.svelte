<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerExternalLink from '#lib/icons/tabler--external-link.svelte';
  import { Action, fromOptional } from '#lib/utils/action.svelte.js';
  import type { ResolvedPathname } from '$app/types';

  let {
    route: _route,
  }: {
    route: Action<ResolvedPathname | undefined> | undefined;
  } = $props();

  let route = $derived(fromOptional(_route, 'hides', 'disables'));
  let resolved = $derived(route.action);
  let isDisabled = $derived(route.isDisabled);
  let isHidden = $derived(route.isHidden);

  let label = $derived.by(() => {
    if (resolved) {
      return `Open ${resolved} in a new tab`;
    }
  });
</script>

{#if !isHidden}
  <Tooltip {label} placement="right" {isDisabled}>
    <Button type="link" variant="light" route={resolved} isNewTab {isDisabled} label={label ?? 'Public page'}>
      <Icon icon={TablerExternalLink} />
    </Button>
  </Tooltip>
{/if}
