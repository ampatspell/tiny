<script lang="ts">
  import type { EntityEditProps } from '@tiny/admin/entities/define';
  import Json from '@tiny/admin/json.svelte';
  import Section from '@tiny/admin/page/section.svelte';

  let { row }: EntityEditProps<'settings'> = $props();
</script>

<Section title="Settings">
  <Json data={row} />
</Section>
