<script lang="ts">
  let { message }: { message: string } = $props();
</script>

<span class="error">{message}</span>

<style lang="scss">
  .error {
    color: var(--tiny-critical-color, #c82829);
    font-family: 'Ubuntu Mono', monospace;
    font-size: 12px;
    font-weight: 600;
  }
</style>
