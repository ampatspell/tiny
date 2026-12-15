<script lang="ts">
  import Page from '@ampatspell/tiny/page/page.svelte';
  import { isHttpError } from '@sveltejs/kit';
  import { blowUp } from './blow-up.remote';

  // Throws twice, so that the server reports an error, then the browser: the admin's error page shows instead
  await blowUp().catch((error) => {
    // Not the error on purpose, such as a 403
    if (!isHttpError(error, 500)) {
      throw error;
    }
    throw new Error('Blew up in the browser on purpose');
  });
</script>

<Page label="Blow up">
  <div class="blow-up">Not blown up</div>
</Page>

<style lang="scss">
  .blow-up {
    padding: 30px 20px;
  }
</style>
