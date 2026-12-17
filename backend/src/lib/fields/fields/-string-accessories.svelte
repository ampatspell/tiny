<script lang="ts">
  import TablerEye from '#lib/icons/tabler--eye.svelte';
  import TablerPencil from '#lib/icons/tabler--pencil.svelte';
  import TablerAlignLeft from '#lib/icons/tabler--align-left.svelte';
  import Accessory from '../accessory.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let isPreviewing = $derived(field.isPreviewing);
  let isFormatting = $derived(field.isFormatting);
</script>

{#if !isPreviewing}
  <Accessory label="Format" icon={TablerAlignLeft} isDisabled={isFormatting} onClick={field.formatValue} />
{/if}
<Accessory
  label={isPreviewing ? 'Edit' : 'Preview'}
  icon={isPreviewing ? TablerPencil : TablerEye}
  isDisabled={isFormatting}
  onClick={field.togglePreview}
/>
