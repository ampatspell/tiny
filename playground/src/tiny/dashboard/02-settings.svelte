<script lang="ts" module>
  export const resource = 'settings';
  export const title = 'Site settings';
</script>

<script lang="ts">
  import { getSettings } from '../settings/settings.remote';

  let settings = $derived(await getSettings());
</script>

{settings.title}
