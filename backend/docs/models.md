# Models

A model is a class with reactive state, in a `*.svelte.ts` file. tiny's own, such as a resource's editor and list, are
made from two classes in `@ampatspell/tiny/utils/models`, which an app's can be too:

- `OptionsModel` is made with options, some of which can follow state.
- `Model` is one without options. Both can say what they are in a log.

## A model with options

This one splits a list into pages. `total` and `size` are its options, which it reads from `this.opts`:

```ts
// src/lib/pagination.svelte.ts
import { OptionsModel } from '@ampatspell/tiny/utils/models';
import type { OptionsInput } from '@ampatspell/tiny/utils/options';

type PaginationOptions = {
  total: number;
  size?: number;
};

export class Pagination extends OptionsModel<PaginationOptions> {
  private picked = $state(0);

  readonly size = $derived(this.opts.size ?? 10);
  readonly count = $derived(Math.max(1, Math.ceil(this.opts.total / this.size)));
  readonly index = $derived(Math.min(this.picked, this.count - 1));
  readonly hasNext = $derived(this.index < this.count - 1);

  next() {
    if (this.hasNext) {
      this.picked = this.index + 1;
    }
  }
}

export const createPagination = (opts: OptionsInput<PaginationOptions>) => {
  return new Pagination(opts);
};
```

Each option is given as a value, or as a `getter()`, from `@ampatspell/tiny/utils/options`, for one that changes:

```svelte
<script lang="ts">
  import { getter } from '@ampatspell/tiny/utils/options';
  import { createPagination } from '#lib/pagination.svelte.js';
  import { getPosts } from '#lib/posts.remote.js';

  let posts = $derived(await getPosts());

  const pagination = createPagination({ total: getter(() => posts?.length ?? 0), size: 20 });
</script>

<p>Page {pagination.index + 1} of {pagination.count}</p>
<button onclick={() => pagination.next()} disabled={!pagination.hasNext}>Next</button>
```

The model reads both the same way, `this.opts.total`, and gets the value it has now. So:

- What a field makes of an option is `$derived`. Without it, the field keeps the value the option had as the model was
  made, even if it's a `getter()`.
- `total: posts.length`, without a `getter()`, is the length it had then, and stays that.
- Read an option from `this.opts` each time: `const { total } = this.opts` and `{ ...this.opts }` have only the values
  it had then.
- `this.opts` can be given as it is to another model that takes the same options: what's a `getter()` stays one.

`OptionsInput<PaginationOptions>` is the type of the options as they're given, each a value or a `getter()`. A model
that needs a constructor of its own takes that, and gives it to `super(opts)`.

## A function with options

`options()`, from `@ampatspell/tiny/utils/options`, does the same for a function: it gives the options to read from.

```ts
import { options, type OptionsInput } from '@ampatspell/tiny/utils/options';

export const useTitle = (_opts: OptionsInput<{ title: string }>) => {
  const opts = options(_opts);
  $effect(() => {
    document.title = opts.title;
  });
};

useTitle({ title: getter(() => post.title) });
```

## A model in a log

A model in a string says which one it is, by its class and a number of its own. Its `meta` lists the fields to show
with it:

```ts
import { Model } from '@ampatspell/tiny/utils/models';

export class Counter extends Model {
  protected readonly meta = this.defineMeta({ serialized: ['count'] });

  count = $state(0);
}

console.log(`${new Counter()}`); // <Counter:1 {count=0}>
```

- `defineMeta()` checks that `serialized` has only the model's public fields. One that's `undefined` isn't shown.
- A build shortens the names of classes, so there it's `<Model:1 {count=0}>`, unless `meta` has a `name`:
  `this.defineMeta({ name: 'Counter', serialized: ['count'] })`.
