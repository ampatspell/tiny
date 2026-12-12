<script lang="ts" module>
  import type { TinyEmails } from '@ampatspell/tiny/server';

  /** What tiny renders the forgot-password email with: whose password is reset, and the page that resets it. */
  export type Props = TinyEmails['forgot-password'];

  /** Sample props, for the email's preview. */
  export const preview: Props = {
    email: 'zeeba@example.com',
    url: 'http://localhost:5173/_admin/reset-password?token=sample',
  };
</script>

<script lang="ts">
  import Layout from '../layout.svelte';

  let { email, url }: Props = $props();
</script>

<Layout>
  <h1 class="title">Reset your password</h1>
  <p class="text">Someone asked to reset the password of {email}. To choose a new one:</p>
  <p class="action">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an absolute URL, opened from an email -->
    <a class="button" href={url}>Reset password</a>
  </p>
  <p class="footer">If it wasn't you, ignore this email: your password stays as it is.</p>
</Layout>

<style lang="scss">
  @use '../theme.scss' as theme;

  .title {
    margin: 0 0 15px;
    font-size: 20px;
  }

  .text {
    margin: 0 0 20px;
  }

  .action {
    margin: 0 0 25px;
  }

  .button {
    display: inline-block;
    padding: 10px 18px;
    background: theme.$accent-color;
    border-radius: 4px;
    color: theme.$button-color;
    text-decoration: none;
  }

  .footer {
    margin: 0;
    font-size: theme.$font-size-small;
    color: theme.$faded-color;
  }
</style>
