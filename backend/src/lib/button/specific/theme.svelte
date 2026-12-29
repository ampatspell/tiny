<script lang="ts">
  import Button from '#lib/button/button.svelte';
  import Icon from '#lib/button/icon.svelte';
  import { useColorScheme } from '#lib/color-scheme.svelte.js';
  import Content from '#lib/dropdown/basic/content.svelte';
  import Clickable from '#lib/dropdown/content/clickable.svelte';
  import { basic } from '#lib/floating/position.js';
  import Tooltip from '#lib/floating/tooltip.svelte';
  import TablerDeviceDesktop from '#lib/icons/tabler--device-desktop.svelte';
  import TablerMoon from '#lib/icons/tabler--moon.svelte';
  import TablerSun from '#lib/icons/tabler--sun.svelte';
  import { withValue } from '#lib/utils/string.js';

  const items = [
    { value: 'system', label: 'System', icon: TablerDeviceDesktop },
    { value: 'light', label: 'Light', icon: TablerSun },
    { value: 'dark', label: 'Dark', icon: TablerMoon },
  ] as const;

  let scheme = useColorScheme();
  let selected = $derived(items.find((item) => item.value === scheme.current)!);
  let label = $derived(withValue('Appearance', selected.label));

  let onSelect = (close: () => void) => (item: (typeof items)[number] | undefined) => {
    if (item) {
      void scheme.pick(item.value);
    }
    close();
  };
</script>

<!-- Whether the admin, and the app's pages in `tiny.svelte`, are light or dark, or as the system is: nothing if the app's
theme has only one -->
{#if !scheme.isFixed}
  <Clickable position={basic({ placement: 'bottom-end' })}>
    {#snippet content({ close })}
      <Content items={[...items]} {selected} onSelect={onSelect(close)} />
    {/snippet}
    {#snippet children({ isOpen, open })}
      <Tooltip {label} placement="bottom-end" isDisabled={isOpen}>
        <Button variant="light" {label} onClick={open} isExpanded={isOpen}>
          <Icon icon={selected.icon} />
        </Button>
      </Tooltip>
    {/snippet}
  </Clickable>
{/if}
