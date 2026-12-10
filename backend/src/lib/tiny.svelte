<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setFloaters } from './floating/floaters/model.svelte';
  import Floaters from './floating/floaters/floaters.svelte';
  import './tiny.scss';

  let { children }: { children?: Snippet } = $props();

  setFloaters();
</script>

<div class="tiny-backend">
  {@render children?.()}
  <Floaters />
</div>
