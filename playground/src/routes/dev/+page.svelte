<script lang="ts">
  import { getWelcomeEmail } from './dev.remote.js';

  let email = $derived(await getWelcomeEmail());

  // In the browser's console, not the server's
  $effect(() => {
    console.log(email.html);
  });
</script>
