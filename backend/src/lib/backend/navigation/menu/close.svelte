<script lang="ts">
  import Icon from '#lib/icon.svelte';
  import TablerX from '#lib/icons/tabler--x.svelte';
  import { useMenu } from './context.svelte.ts';

  let menu = useMenu();
</script>

<button type="button" class="close" aria-label="Close menu" onclick={menu?.close}>
  <Icon icon={TablerX} />
</button>

<style lang="scss">
  .close {
    --tiny-focus-border-color: var(--tiny-navigation-focus-border-color);
    align-self: flex-start;
    /* Its icon is above the items', with more around it to press */
    margin: 0 10px 10px 10px;
    padding: 10px;
    border-radius: 4px;
  }
</style>
