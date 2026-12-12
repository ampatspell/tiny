<script lang="ts">
  import { getWelcomeEmail } from './dev.remote.js';

  let email = $derived(await getWelcomeEmail());

  // In the browser's console, not the server's
  $effect(() => {
    console.log(email.html);
  });
</script>

<iframe class="email" title={email.subject} srcdoc={email.html}></iframe>

<style lang="scss">
  .email {
    display: block;
    width: 100%;
    height: 100vh;
    border: none;
  }
</style>
