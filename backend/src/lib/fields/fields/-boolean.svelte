<script lang="ts">
  import { useBusy } from '#lib/busy.svelte.js';
  import Checkbox from '#lib/checkbox.svelte';
  import Container from '../container.svelte';
  import type { BooleanField } from './boolean.svelte.ts';

  let { field }: { field: BooleanField } = $props();

  let busy = useBusy();
  let id = $props.id();

  let value = $derived(field.value);
  let onInput = $derived(field.onInput);
  let isBusy = $derived(busy.isBusy);
</script>

<Container {field} {id}>
  {#snippet children({ aria })}
    <div class="boolean">
      <Checkbox {id} {aria} {value} {onInput} {isBusy} />
    </div>
  {/snippet}
</Container>

<style lang="scss">
  .boolean {
    /* As tall as an input, to line up with one in the same row */
    height: 26px;
    display: flex;
    flex-direction: row;
    align-items: center;
  }
</style>
