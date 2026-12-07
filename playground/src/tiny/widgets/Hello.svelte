<!-- A host-app widget rendered inside the admin dashboard. It can use the app's own #lib. -->
<script lang="ts">
  import { greeting } from '#lib/greeting.ts';

  let count = $state(0);
</script>

<p>{greeting('admin')}</p>
<button onclick={() => count++}>Clicked {count} times</button>
