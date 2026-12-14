<script lang="ts">
  import GooseIcon from '@ampatspell/tiny/icons/iconoven--goose.svelte';
</script>

<!-- `<Goose />` in markdown: a goose, 32px -->
<span class="goose"><GooseIcon /></span>

<style lang="scss">
  .goose {
    display: inline-flex;
    vertical-align: middle;
    width: 32px;
    height: 32px;
    > :global(svg) {
      width: 100%;
      height: 100%;
    }
  }
</style>
