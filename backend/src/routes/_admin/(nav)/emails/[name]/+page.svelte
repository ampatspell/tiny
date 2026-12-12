<script lang="ts">
  import Preview from '#lib/email-preview/preview.svelte';
  import { page } from '$app/state';

  let name = $derived(page.params.name!);
</script>

<Preview {name} />
