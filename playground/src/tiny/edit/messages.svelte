<script lang="ts">
  import type { EntityEditProps } from '@tiny/admin/entities/define';
  import Json from '@tiny/admin/json.svelte';
  import Section from '@tiny/admin/page/section.svelte';

  let { row }: EntityEditProps<'messages'> = $props();
</script>

<Section title="Message">
  <Json data={row} />
</Section>
