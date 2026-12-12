<script lang="ts">
  import TablerMail from '#lib/icons/tabler--mail.svelte';
  import Page from '#lib/page/page.svelte';
  import Placeholder from '#lib/placeholder.svelte';
  import { useFloaters } from '#lib/floating/floaters/model.svelte.js';
  import type { Floater } from '#lib/floating/floater/model.svelte.js';
  import { getEmailPreview } from './email-preview.remote';
  import { openLink } from './link.svelte';

  /**
   * An email, rendered with its body's `preview` props: its subject, its HTML and its plain text. One of tiny's the app
   * doesn't have says where to add it.
   */
  let { name }: { name: string } = $props();

  let email = $derived(await getEmailPreview(name));

  let floaters = useFloaters();
  let frame = $state<HTMLIFrameElement>();
  // The link whose floater is open, if any
  let open: { anchor: Element; floater: Floater } | undefined;

  // `link`'s place in the window: its rect in the frame's document, moved by the frame's own
  const placeOf = (frame: HTMLIFrameElement, link: Element) => {
    return {
      contextElement: frame,
      getBoundingClientRect: () => {
        const outer = frame.getBoundingClientRect();
        const inner = link.getBoundingClientRect();
        const x = outer.left + frame.clientLeft + inner.left;
        const y = outer.top + frame.clientTop + inner.top;
        return new DOMRect(x, y, inner.width, inner.height);
      },
    };
  };

  // A click in the frame doesn't reach the window, where an open floater closes on a click outside it: hand it to the
  // frame first. A link's click opens a floater at it, in place of navigating the frame; on the link whose floater is
  // open, it only closes that, as a click on a floater's reference does.
  const onFrameClick = (e: MouseEvent) => {
    if (!frame) {
      return;
    }
    // The frame's elements are of its own window: not `instanceof Element` here
    const anchor = (e.target as Element | null)?.closest?.('a[href]');
    const href = anchor?.getAttribute('href');
    const isOpen = !!anchor && open?.anchor === anchor;
    frame.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    if (!anchor || !href) {
      return;
    }
    e.preventDefault();
    if (!isOpen) {
      const floater = openLink({ floaters, reference: placeOf(frame, anchor), href });
      open = { anchor, floater };
      floater.response.then(() => {
        if (open?.floater === floater) {
          open = undefined;
        }
      });
    }
  };

  // Scrolling the frame would leave the floater where the link was
  const onFrameScroll = () => {
    open?.floater.close();
  };

  // Each email loads a new document into the frame
  const onload = () => {
    const window = frame?.contentWindow;
    window?.document.addEventListener('click', onFrameClick);
    window?.addEventListener('scroll', onFrameScroll);
  };
</script>

<Page label={name}>
  {#if email}
    <div class="preview">
      <div class="subject">
        <div class="label">Subject</div>
        <div class="value">{email.subject}</div>
      </div>
      <div class="content">
        <iframe class="html" title="HTML" srcdoc={email.html} bind:this={frame} {onload}></iframe>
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
