<script lang="ts">
  // `<Variant />` in markdown: the variant it renders in, which tiny gives each component
  let { variant }: { variant: Tiny.MarkdownVariant } = $props();
</script>

<span class="variant">{variant}</span>

<style lang="scss">
  .variant {
    padding: 1px 6px;
    border-radius: 4px;
    background: #eef4ff;
    font-family: monospace;
  }
</style>
