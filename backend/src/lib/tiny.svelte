<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';
  import DisableZoom from './disable-zoom.svelte';
  import './tiny.scss';

  let { children }: { children?: Snippet } = $props();

  setFloaters();
</script>

<DisableZoom />

<div class="tiny-backend">
  {@render children?.()}
  <Floaters />
</div>
