<script lang="ts">
  import TablerMail from '#lib/icons/tabler--mail.svelte';
  import Page from '#lib/page/page.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { getEmailPreview } from './email-preview.remote';

  /**
   * An email, rendered with its body's `preview` props: its subject, its HTML and its plain text. One of tiny's the app
   * doesn't have says where to add it.
   */
  let { name }: { name: string } = $props();

  let email = $derived(await getEmailPreview(name));
</script>

<Page label={name}>
  {#if email}
    <div class="preview">
      <div class="subject">
        <div class="label">Subject</div>
        <div class="value">{email.subject}</div>
      </div>
      <div class="content">
        <iframe class="html" title="HTML" srcdoc={email.html}></iframe>
        <pre class="text">{email.text}</pre>
      </div>
    </div>
  {:else}
    <Placeholder icon={TablerMail} label="Add src/tiny/emails/{name}/ to turn this on" />
  {/if}
</Page>

<style lang="scss">
  .preview {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 15px;
    padding: 15px;
    min-height: 0;
    > .subject {
      display: flex;
      flex-direction: column;
      gap: 4px;
      > .label {
        font-size: var(--tiny-font-size-small);
        color: var(--tiny-faded-color-1);
      }
    }
    > .content {
      flex: 1;
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
      min-height: 0;
      > .html,
      > .text {
        flex: 1 1 320px;
        min-height: 400px;
        margin: 0;
        border: 1px solid var(--tiny-border-color-1);
        border-radius: 4px;
      }
      > .text {
        padding: 15px;
        overflow: auto;
        white-space: pre-wrap;
        font-family: inherit;
        font-size: var(--tiny-font-size-small);
      }
    }
  }
</style>
