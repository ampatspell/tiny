<svelte:options css="injected" />

<script lang="ts">
  import type { Snippet } from 'svelte';

  /** An email's frame: its subject, and its content in a white card, centered, at most 560px wide. */
  let { subject, children }: { subject: string; children: Snippet } = $props();
</script>

<svelte:head>
  <title>{subject}</title>
</svelte:head>

<table class="layout" role="presentation" width="100%" cellpadding="0" cellspacing="0">
  <tbody>
    <tr>
      <td align="center">
        <table class="content" role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tbody>
            <tr>
              <td>
                {@render children()}
              </td>
            </tr>
          </tbody>
        </table>
      </td>
    </tr>
  </tbody>
</table>

<style lang="scss">
  // The emails' look: `renderEmail` resolves these into each style as it inlines it, as email clients don't support
  // custom properties
  .layout {
    --font-family: 'Ubuntu Mono', monospace;
    --font-size: 15px;
    --font-size-small: 13px;
    --color: rgba(0, 0, 0, 0.8);
    --faded-color: rgba(0, 0, 0, 0.5);
    --background-color: #f5f5f5;
    --card-color: #fff;
    --border-color: rgba(0, 0, 0, 0.1);
    --accent-color: #ff6660;
    --button-color: #fff;

    padding: 30px 15px;
    background: var(--background-color);
    font-family: var(--font-family);
    font-size: var(--font-size);
    line-height: 1.4;
    color: var(--color);
  }

  .content {
    max-width: 560px;
    padding: 30px;
    background: var(--card-color);
    border: 1px solid var(--border-color);
    border-radius: 6px;
  }
</style>
