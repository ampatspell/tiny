<script lang="ts">
  import { getter } from '#lib/utils/options.svelte.js';
  import Content from './content.svelte';
  import Header from '../header.svelte';
  import { createMonth } from '../month.svelte.ts';

  let {
    date,
    onUpdate,
    autofocus,
  }: {
    date: Temporal.PlainDate | undefined;
    onUpdate: (date: Temporal.PlainDate) => void;
    // Takes the focus when it's shown, such as in a floater, and gives it back when it's removed
    autofocus?: boolean;
  } = $props();

  let month = createMonth({
    date: getter(() => date),
    onUpdate: getter(() => onUpdate),
  });
</script>

<div class="month">
  <Header {month} />
  <Content {month} {autofocus} />
</div>

<style lang="scss">
  .month {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 5px;
  }
</style>
