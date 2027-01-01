<script lang="ts">
  import Screen from '#lib/screen.svelte';
  import type { Attachment } from 'svelte/attachments';
  import type { EmailEditor } from './emails.svelte';

  let { editor }: { editor: EmailEditor } = $props();
  let email = $derived(editor.email);

  /** Keeps an iframe as tall as its document, which it doesn't do by itself: as it loads, and as it wraps to a width. */
  const fitContent: Attachment<HTMLIFrameElement> = (iframe) => {
    // None once a link in the email has taken the iframe to another site
    const getRoot = () => iframe.contentDocument?.documentElement;

    const observer = new ResizeObserver(() => {
      const root = getRoot();
      if (root) {
        iframe.style.height = `${Math.ceil(root.getBoundingClientRect().height)}px`;
      }
    });

    // Each load is a new document
    const onLoad = () => {
      observer.disconnect();
      const root = getRoot();
      if (root) {
        observer.observe(root);
      }
    };

    iframe.addEventListener('load', onLoad);
    return () => {
      iframe.removeEventListener('load', onLoad);
      observer.disconnect();
    };
  };
</script>

<div class="email">
  <Screen>
    <iframe title={email.subject} srcdoc={email.html} {@attach fitContent}></iframe>
  </Screen>
</div>

<style lang="scss">
  .email {
    padding: 10px;
    iframe {
      display: block;
      width: 100%;
      border: none;
      background: #fff;
    }
  }
</style>
