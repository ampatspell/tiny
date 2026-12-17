<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import TablerEye from '#lib/icons/tabler--eye.svelte';
  import TablerPencil from '#lib/icons/tabler--pencil.svelte';
  import TablerAlignLeft from '#lib/icons/tabler--align-left.svelte';
  import Input from '#lib/input.svelte';
  import Accessory from '../accessory.svelte';
  import Container from '../container.svelte';
  import Preview from './-preview.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let busy = useBusy();
  let id = $props.id();

  let type = $derived(field.type);
  let rows = $derived(field.rows);
  let value = $derived(field.value);
  let autofocus = $derived(field.autofocus);
  let autocomplete = $derived(field.autocomplete);
  let onInput = $derived(field.onInput);
  let isBusy = $derived(busy.isBusy);
  let isMarkdown = $derived(field.format === 'markdown');
  let isPreviewing = $derived(isMarkdown && field.isPreviewing);
  let isFormatting = $derived(field.isFormatting);
</script>

{#snippet accessories()}
  {#if !isPreviewing}
    <Accessory label="Format" icon={TablerAlignLeft} isDisabled={isFormatting} onClick={field.formatValue} />
  {/if}
  <Accessory
    label={isPreviewing ? 'Edit' : 'Preview'}
    icon={isPreviewing ? TablerPencil : TablerEye}
    isDisabled={isFormatting}
    onClick={field.togglePreview}
  />
{/snippet}

<Container {field} id={isPreviewing ? undefined : id} accessories={isMarkdown ? accessories : undefined}>
  {#if isPreviewing}
    <Preview {field} />
  {:else}
    <Input {id} {type} {rows} {value} {onInput} {autofocus} {autocomplete} isBusy={isBusy || isFormatting} />
  {/if}
</Container>
