<script lang="ts">
  import Color from '#lib/color.svelte';
  import Container from '../container.svelte';
  import type { ColorField } from './color.svelte.ts';

  let { field }: { field: ColorField } = $props();

  let id = $props.id();
  let value = $derived(field.value);
  let onInput = $derived(field.onInput);
</script>

<Container {field} inputId={id}>
  <Color {id} {value} {onInput} />
</Container>
