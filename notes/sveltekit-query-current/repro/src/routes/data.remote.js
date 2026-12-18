import { query } from '$app/server';

// Slow, so that garbage is collected before it resolves. `key` gives each caller a cache entry of its own
export const getData = query('unchecked', async (key) => {
  await new Promise((resolve) => setTimeout(resolve, 3000));
  return `data for ${key}`;
});
