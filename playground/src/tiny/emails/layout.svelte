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
  @use './theme.scss' as theme;

  .layout {
    background: theme.$background-color;
    padding: 30px 15px;
    font-family: theme.$font-family;
    font-size: theme.$font-size;
    font-weight: theme.$font-weight;
    line-height: 1.4;
    color: theme.$color;
  }

  .content {
    max-width: 560px;
    padding: 30px;
    background: theme.$card-color;
    border: 1px solid theme.$border-color;
    border-radius: 6px;
  }
</style>
