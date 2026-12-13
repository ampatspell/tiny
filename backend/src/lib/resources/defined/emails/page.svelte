<script lang="ts">
  import type { EmailEdit } from './emails.svelte';

  let { editor }: { editor: EmailEdit } = $props();
  let email = $derived(editor.email);
</script>

<iframe class="email" title={email.subject} srcdoc={email.html}></iframe>

<style lang="scss">
  .email {
    flex: 1;
    display: block;
    width: 100%;
    border: none;
    background: #fff;
  }
</style>
