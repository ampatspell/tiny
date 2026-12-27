<script lang="ts">
  import Button from '../../header/button.svelte';
  import TablerSquareRoundedMinus from '../../icons/tabler--square-rounded-minus.svelte';

  let {
    what,
    onDeselect,
  }: {
    /** What's selected, such as `image` or `5 images`. */
    what: string;
    onDeselect: () => void;
  } = $props();
</script>

<Button label="Deselect {what}" icon={TablerSquareRoundedMinus} onClick={onDeselect} />
