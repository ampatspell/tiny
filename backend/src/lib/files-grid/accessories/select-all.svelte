<script lang="ts">
  import Button from '../../header/button.svelte';
  import TablerSquareRoundedCheck from '../../icons/tabler--square-rounded-check.svelte';

  let { onSelectAll }: { onSelectAll: () => void } = $props();
</script>

<Button label="Select all images" icon={TablerSquareRoundedCheck} onClick={onSelectAll} />
