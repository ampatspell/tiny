<script lang="ts">
  let { message }: { message: string } = $props();
</script>

<span class="error">{message}</span>

<style lang="scss">
  .error {
    color: var(--tiny-critical-color);
    font-family: var(--tiny-font-family);
    font-size: 12px;
    font-weight: 600;
  }
</style>
