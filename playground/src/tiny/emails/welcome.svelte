<svelte:options css="injected" />

<script lang="ts">
  import Layout from './layout.svelte';

  /** A welcome for a new user: their name, and where they sign in. */
  let { name, url }: { name: string; url: string } = $props();
</script>

<Layout subject="Welcome, {name}">
  <h1 class="title">Hi {name}</h1>
  <p class="text">Your account is ready. Sign in to start adding things:</p>
  <p class="action">
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- an absolute URL, opened from an email -->
    <a class="button" href={url}>Sign in</a>
  </p>
  <p class="footer">If you didn't sign up, you can ignore this email.</p>
</Layout>

<style lang="scss">
  @use './theme.scss' as theme;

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
