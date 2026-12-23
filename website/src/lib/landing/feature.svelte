<script lang="ts">
  import { resolve } from '$app/paths';

  // One of the landing page's features: `doc` is the name of the doc about it
  let { title, description, doc }: { title: string; description: string; doc: string } = $props();
</script>

<a class="feature" href={resolve('/(site)/docs/[name=doc]', { name: doc })}>
  <span class="title">{title}</span>
  <span class="description">{description}</span>
</a>

<style lang="scss">
  .feature {
    display: flex;
    flex-direction: column;
    gap: 5px;
    padding: 15px;
    border: 1px solid var(--tiny-border-color-1);
    border-radius: 3px;
    text-decoration: none;
    transition: 0.15s ease-in-out background-color;
    &:hover {
      background: var(--tiny-selected-background-color-1);
    }
    > .title {
      font-weight: 700;
    }
  }
</style>
