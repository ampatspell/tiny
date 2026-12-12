<script lang="ts">
  import type { Snippet } from 'svelte';

  /** An email's frame: its content in a white card, centered, at most 560px wide. */
  let { children }: { children: Snippet } = $props();
</script>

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
  @use '@ampatspell/tiny/tokens.scss' as tiny;

  .layout {
    background: tiny.$selected-background-color-1;
    padding: 30px 15px;
    font-family: tiny.$font-family;
    font-size: tiny.$font-size;
    font-weight: tiny.$font-weight;
    line-height: 1.4;
    color: tiny.$color;
  }

  .content {
    max-width: 560px;
    padding: 30px;
    background: tiny.$white-color;
    border: 1px solid tiny.$border-color-1;
    border-radius: 6px;
  }
</style>
