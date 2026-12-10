<script lang="ts">
  import { on } from 'svelte/events';
  import type { Attachment } from 'svelte/attachments';

  // No page zoom while this is mounted: pinch and double-tap. The element covering the page also needs
  // `touch-action: pan-x pan-y` (see `.tiny-backend`), for double-tap zoom where the viewport tag is ignored.

  // WebKit (every iOS browser) ignores the viewport's `user-scalable=no` and doesn't reliably honour `touch-action`
  // for pinches, so they're cancelled here: its own gesture events, and any touch move with more than one finger.
  // Not with `ontouchmove`: Svelte adds touch listeners as passive, and those can't prevent anything.
  const options = { passive: false };

  const prevent = (event: Event) => {
    event.preventDefault();
  };

  const preventPinch = (event: TouchEvent) => {
    if (event.touches.length > 1) {
      event.preventDefault();
    }
  };

  const gestures: Attachment<Document> = (doc) => {
    const removes = ['gesturestart', 'gesturechange', 'gestureend'].map((name) => on(doc, name, prevent, options));
    return () => {
      for (const remove of removes) {
        remove();
      }
    };
  };

  const pinch: Attachment<Document> = (doc) => {
    return on(doc, 'touchmove', preventPinch, options);
  };
</script>

<svelte:document {@attach gestures} {@attach pinch} />

<!-- Comes after the app's own viewport tag, so it wins while this is mounted; removed again with it -->
<svelte:head>
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
</svelte:head>
