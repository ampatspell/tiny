<script lang="ts">
  import TablerEye from '#lib/icons/tabler--eye.svelte';
  import TablerPencil from '#lib/icons/tabler--pencil.svelte';
  import TablerAlignLeft from '#lib/icons/tabler--align-left.svelte';
  import { sentenceCase } from '#lib/utils/string.js';
  import Accessory from '../accessory.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let isPreviewing = $derived(field.isPreviewing);
  let isFormatting = $derived(field.isFormatting);
  let format = $derived(sentenceCase(`Format ${field.label}`));
  let preview = $derived(sentenceCase(`${isPreviewing ? 'Edit' : 'Preview'} ${field.label}`));
</script>

{#if !isPreviewing}
  <Accessory label={format} icon={TablerAlignLeft} isDisabled={isFormatting} onClick={field.formatValue} />
{/if}
<Accessory
  label={preview}
  icon={isPreviewing ? TablerPencil : TablerEye}
  isDisabled={isFormatting}
  onClick={field.togglePreview}
/>
