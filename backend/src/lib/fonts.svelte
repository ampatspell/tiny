<script module lang="ts">
  /** A font family's axes, each with the values to load, such as `{ wght: [400, 700] }`; `{}` loads its default. */
  export type FontAxes = Record<string, (number | string)[]>;

  /** The Google Fonts a page loads. */
  export type Fonts = {
    /** The families to load, keyed by name, each with its axes. */
    families: Record<string, FontAxes>;
    /** How text shows while its font loads. */
    display?: 'auto' | 'block' | 'swap' | 'fallback' | 'optional';
  };
</script>

<script lang="ts">
  let {
    fonts,
  }: {
    /** The fonts to load. */
    fonts: Fonts;
  } = $props();

  // Google's css2 API wants lowercase (registered) axis tags first, each group alphabetical.
  const compareTags = (a: string, b: string) => {
    const isLowerA = a === a.toLowerCase();
    const isLowerB = b === b.toLowerCase();
    if (isLowerA !== isLowerB) {
      return isLowerA ? -1 : 1;
    }
    return a.localeCompare(b);
  };

  // Tuples are listed in numeric order, by their first axis, then the next.
  const compareTuples = (a: string[], b: string[]) => {
    for (let i = 0; i < a.length; i++) {
      const diff = Number(a[i]) - Number(b[i]);
      if (diff !== 0) {
        return diff;
      }
    }
    return 0;
  };

  // `Ubuntu Mono` with `{ wght: [400, 700] }` → `Ubuntu+Mono:wght@400;700`.
  const toFamily = (name: string, axes: FontAxes) => {
    const family = encodeURIComponent(name).replaceAll('%20', '+');
    const tags = Object.keys(axes)
      .filter((tag) => axes[tag].length > 0)
      .sort(compareTags);
    if (tags.length === 0) {
      return family;
    }
    const tuples = tags
      .reduce<string[][]>(
        (acc, tag) => acc.flatMap((tuple) => axes[tag].map((value) => [...tuple, String(value)])),
        [[]],
      )
      .sort(compareTuples);
    return `${family}:${tags.join(',')}@${tuples.map((tuple) => tuple.join(',')).join(';')}`;
  };

  let url = $derived.by(() => {
    const families = Object.entries(fonts.families).map(([name, axes]) => `family=${toFamily(name, axes)}`);
    if (families.length === 0) {
      return undefined;
    }
    const display = fonts.display ? [`display=${fonts.display}`] : [];
    return `https://fonts.googleapis.com/css2?${[...families, ...display].join('&')}`;
  });
</script>

<svelte:head>
  {#if url}
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin="anonymous" />
    <link href={url} rel="preload" as="style" />
    <link href={url} rel="stylesheet" />
  {/if}
</svelte:head>
