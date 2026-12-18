<script lang="ts">
  // Why a form couldn't be saved, such as its fields' `rejection`: above its fields, and read out by screen readers
  let { label }: { label: string } = $props();
</script>

<div class="rejection" role="alert">{label}</div>

<style lang="scss">
  .rejection {
    font-size: var(--tiny-font-size-small);
    color: var(--tiny-critical-color);
    overflow-wrap: anywhere;
    user-select: text;
    cursor: default;
  }
</style>
