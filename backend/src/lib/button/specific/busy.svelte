<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import TablerCloudFilled from '#lib/icons/tabler--cloud-filled.svelte';
  import TablerCloud from '#lib/icons/tabler--cloud.svelte';
  import { compact } from '#lib/media-queries.js';
  import Button, { type ButtonType } from '../button.svelte';
  import Icon from '../icon.svelte';
  import Label from '../label.svelte';

  let {
    label,
    type,
    onClick,
  }: {
    label: string;
    type?: ButtonType;
    onClick: () => void;
  } = $props();

  let busy = useBusy();
  let isBusy = $derived(busy.isBusy);
  let isCompact = $derived(compact.current);
  let icon = $derived(isBusy ? TablerCloudFilled : TablerCloud);
</script>

<Button {label} {onClick} {isBusy} {type}>
  <!-- Only its icon on a narrow screen, whose header has little room -->
  {#if !isCompact}
    <Label {label} />
  {/if}
  <Icon {icon} />
</Button>
