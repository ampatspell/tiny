<script lang="ts">
  import admin from './admin.png';
  import form from './form.png';

  // A screenshot by its name: `wide` ones fill the page's width, the others are as wide as they are
  const screenshots = {
    admin: { src: admin, width: 1100, height: 440, wide: true },
    form: { src: form, width: 280, height: 373, wide: false },
  };

  let { name, alt }: { name: keyof typeof screenshots; alt: string } = $props();

  let { src, width, height, wide } = $derived(screenshots[name]);
</script>

<img class={['screenshot', { wide }]} {src} {width} {height} {alt} />

<style lang="scss">
  .screenshot {
    display: block;
    height: auto;
    border-radius: 6px;
    box-shadow:
      0px 12px 32px -4px rgba(16, 24, 40, 0.14),
      0px 2px 8px 0px rgba(0, 0, 0, 0.12);
    &.wide {
      width: 100%;
    }
  }

  // CSS's, as in the docs' layout
  @media (max-width: 720px) {
    .screenshot.wide {
      aspect-ratio: 5 / 4;
      object-fit: cover;
      object-position: left top;
    }
  }
</style>
