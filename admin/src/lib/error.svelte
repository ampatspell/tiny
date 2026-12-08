<script lang="ts">
  import { page } from '$app/state';
  import TablerBalloon from './icons/tabler--balloon.svelte';
  import Placeholder from './placeholder.svelte';
  import { isTruthy } from './utils/array';

  let status = $derived(page.status);
  let error = $derived(page.error?.message ?? 'Unknown error');
  let label = $derived.by(() => {
    return [status !== 200 && status, error].filter(isTruthy).join(' ');
  });
</script>

<Placeholder icon={TablerBalloon} {label} />
