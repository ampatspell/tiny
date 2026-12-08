<script lang="ts">
  import Json from '@tiny/admin/json.svelte';
  import Section from '@tiny/admin/page/section.svelte';
  import type { SettingsEdit } from './index.svelte';

  let { edit }: { edit: SettingsEdit } = $props();
</script>

<Section title="Settings">
  <!-- <Json data={edit.data} /> -->
</Section>
