<script lang="ts">
  import Page from '@ampatspell/tiny/page/page.svelte';
  import { blowUp } from './blow-up.remote';

  // Never resolves: the page shows the admin's error page instead, a 403 without the `foobar` role
  await blowUp();
</script>

<Page label="Blow up">
  <div class="blow-up">Not blown up</div>
</Page>

<style lang="scss">
  .blow-up {
    padding: 30px 20px;
  }
</style>
