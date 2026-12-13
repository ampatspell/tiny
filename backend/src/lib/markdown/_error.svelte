<script lang="ts">
  let { message }: { message: string } = $props();
</script>

<span class="error">{message}</span>

<style lang="scss">
  .error {
    color: var(--tiny-critical-color, #d92d20);
    font-family: monospace;
  }
</style>
