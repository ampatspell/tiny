<script>
  import { onMount } from 'svelte';
  import { getData } from './data.remote';

  // Nothing references the query once `current` has been read
  let derived = $derived(getData('derived').current);

  // The same, but referenced for as long as the component is
  const query = getData('held');
  let held = $derived(query.current);

  // Allocates for 2 seconds, so that the browser collects garbage while the queries are loading
  onMount(() => {
    const started = Date.now();
    const interval = setInterval(() => {
      if (Date.now() - started > 2000) {
        clearInterval(interval);
      } else {
        Array.from({ length: 500_000 }, (_, index) => ({ index }));
      }
    }, 50);
    return () => clearInterval(interval);
  });
</script>

<p>Both should show their data after 3 seconds:</p>
<ul>
  <li>derived: <b id="derived">{derived ?? 'undefined'}</b></li>
  <li>held: <b id="held">{held ?? 'undefined'}</b></li>
  <li>template: <b id="template">{getData('template').current ?? 'undefined'}</b></li>
</ul>
