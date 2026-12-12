<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { getEmailNames, getEmailPreview } from '../emails.remote';

  let names = $derived(await getEmailNames());
  let email = $derived(await getEmailPreview(page.params.name!));
</script>

<svelte:head>
  <title>{email.subject}</title>
</svelte:head>

<div class="preview">
  <nav class="names">
    {#each names as name (name)}
      <a href={resolve('/emails/[name]', { name })} class:selected={name === page.params.name}>{name}</a>
    {/each}
  </nav>
  <div class="subject">{email.subject}</div>
  <div class="content">
    <iframe class="html" title="HTML" srcdoc={email.html}></iframe>
    <pre class="text">{email.text}</pre>
  </div>
</div>

<style lang="scss">
  .preview {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding: 15px;
    height: 100vh;
    font-family: monospace;
    > .names {
      display: flex;
      gap: 10px;
      > a {
        color: inherit;
        &.selected {
          font-weight: bold;
        }
      }
    }
    > .subject {
      font-size: 16px;
    }
    > .content {
      flex: 1;
      display: flex;
      gap: 10px;
      min-height: 0;
      > .html,
      > .text {
        flex: 1;
        border: 1px solid rgb(0 0 0 / 0.1);
      }
      > .text {
        margin: 0;
        padding: 15px;
        overflow: auto;
        white-space: pre-wrap;
      }
    }
  }
</style>
