<script lang="ts">
  import Button from '../../header/button.svelte';
  import TablerSquareRoundedPlus from '../../icons/tabler--square-rounded-plus.svelte';

  let { onAdd }: { onAdd: () => void } = $props();
</script>

<Button label="Add images" icon={TablerSquareRoundedPlus} onClick={onAdd} />
