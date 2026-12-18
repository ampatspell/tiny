<script lang="ts">
  let { label }: { label: string | undefined } = $props();
</script>

{#if label}
  <div class="title">{label}</div>
{/if}

<style lang="scss">
  .title {
    font-weight: 700;
    min-width: 0;
    white-space: nowrap;
    text-overflow: ellipsis;
    overflow: hidden;
  }
</style>
