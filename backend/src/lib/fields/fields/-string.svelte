<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Input from '#lib/input.svelte';
  import Container from '../container.svelte';
  import Accessories from './-string-accessories.svelte';
  import Preview from './-string-preview.svelte';
  import type { StringField } from './string.svelte.ts';

  let { field }: { field: StringField } = $props();

  let busy = useBusy();
  let id = $props.id();

  let type = $derived(field.type);
  let rows = $derived(field.rows);
  let height = $derived(field.height);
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
  <Accessories {field} />
{/snippet}

<Container {field} {height} id={isPreviewing ? undefined : id} accessories={isMarkdown ? accessories : undefined}>
  {#snippet children({ aria })}
    {#if isPreviewing}
      <Preview {field} />
    {:else}
      <Input {id} {aria} {type} {rows} {value} {onInput} {autofocus} {autocomplete} isBusy={isBusy || isFormatting} />
    {/if}
  {/snippet}
</Container>
