<script lang="ts" module>
  /** What the welcome email shows: who it's for, and where they sign in. */
  export type Props = {
    /** The new user's name. */
    name: string;
    /** Where they sign in. */
    url: string;
  };

  /** Sample props, for the email's preview. */
  export const preview: Props = {
    name: 'Zeeba & Co',
    url: 'http://localhost:5173/_admin',
  };
</script>

<script lang="ts">
  import Layout from '../layout.svelte';

  let { name, url }: Props = $props();
</script>

<Layout>
  <h1 class="title">Hi {name}</h1>
  <p class="text">Your account is ready. Sign in to start adding things:</p>
  <p class="action">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an absolute URL, opened from an email -->
    <a class="button" href={url}>Sign in</a>
  </p>
  <p class="footer">If you didn't sign up, you can ignore this email.</p>
</Layout>

<style lang="scss">
  @use '@ampatspell/tiny/tokens.scss' as tiny;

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
    background: tiny.$accent-color-2;
    border-radius: 4px;
    color: tiny.$white-color;
    text-decoration: none;
  }

  .footer {
    margin: 0;
    font-size: tiny.$font-size-small;
    color: tiny.$faded-color-1;
  }

  @media (max-width: 480px) {
    .title {
      font-size: 18px;
    }
  }
</style>
