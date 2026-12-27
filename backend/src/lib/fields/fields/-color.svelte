<script lang="ts">
  import Color from '#lib/color.svelte';
  import Container from '../container.svelte';
  import type { ColorField } from './color.svelte.ts';

  let { field }: { field: ColorField } = $props();

  let value = $derived(field.value);
  let onInput = $derived(field.onInput);
</script>

<Container {field}>
  {#snippet children({ aria })}
    <Color {aria} {value} {onInput} />
  {/snippet}
</Container>
