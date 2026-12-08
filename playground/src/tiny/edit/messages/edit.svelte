<script lang="ts">
  import Json from '@tiny/admin/json.svelte';
  import Section from '@tiny/admin/page/section.svelte';
  import type { MessagesEdit } from './index.svelte';

  let { edit }: { edit: MessagesEdit } = $props();
</script>

<Section title="Message">
  <!-- <Json data={edit.data} /> -->
</Section>
