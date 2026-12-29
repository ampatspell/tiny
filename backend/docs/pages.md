# Tiny's UI on an app's pages

An app's own pages, outside `/_admin`, can be made with the admin's components: its pages, buttons, forms, fields,
dropdowns and popups. That suits an internal app, whose pages needn't look apart from its admin.

Wrap the pages in `tiny.svelte`, in a layout. In a
[group](https://svelte.dev/docs/kit/advanced-routing#Advanced-layouts)'s layout it's for the group's pages, and the
others keep a look of their own. In the root one it's for all of them:

```svelte
<!-- src/routes/(app)/+layout.svelte -->
<script lang="ts">
  import Tiny from '@ampatspell/tiny/tiny.svelte';
  import type { Snippet } from 'svelte';

  let { children }: { children: Snippet } = $props();
</script>

<Tiny>
  {@render children()}
</Tiny>
```

In the root layout it's for the admin too, whose own `tiny.svelte` then only renders its children. What's beside the pages
there, such as a header, is beside the admin as well: put it in a group's layout. Who may see the pages is up to
[`src/tiny/validate.ts`](access.md), as for any other.

## What it does

- It has the look: the [theme](theme.md)'s colors, light or dark as picked in the admin's dashboard or as the system is,
  and its font. `@ampatspell/tiny/button/specific/theme.svelte` is the dashboard's switch, for a page of the app's,
  and `@ampatspell/tiny/page/accessories/user.svelte` the signed-in user's email and role beside it, with
  `@ampatspell/tiny/page/accessories/spacer.svelte` for space between the two.
- It has the popups. Without it, what opens one, such as a dropdown, a date field or `useConfirm()`, throws.
- It has a reset, which wins over what the app styles by element (`button {}`, `a {}`), and over some of
  [Tailwind](../README.md#tailwind)'s classes. A component's own styles win over it. `@ampatspell/tiny/reset.scss` isn't
  needed for the pages in it.
- It's as high as the window, or as the page, which scrolls with the window if it's longer. In a `Page`, from
  `@ampatspell/tiny/page/page.svelte`, it scrolls under a header instead, as in the admin.
- Text has a `line-height` of 1, for single lines: give what wraps one of its own. Markdown has.
- It can't be zoomed on a phone, as the admin can't. Pages to read should be: `<Tiny isZoomDisabled={false}>`. iOS then
  also zooms to an input as it gets the focus. The admin can't be zoomed either way.

These pages render on the server, light or dark as picked in the dashboard, which is in a cookie. Prerendered ones don't
know it, and may show for a moment in the system's colors. Nor does the server know how wide the window is: they may show
for a moment as on a wide screen. As the admin does, a layout can leave rendering to the browser:

```ts
// src/routes/(app)/+layout.ts
export const ssr = false;
```

[Markdown](markdown.md) looks as on the app's other pages, not as in the admin: with the app's styles for `.markdown`.
Its code is light or dark as the page is, unless its variant has a theme of its own.

## A form

`createFields()` makes the [fields](fields.md) of a form that isn't a resource's editor. It's given the data they edit,
and a function that defines them, as an editor's `define()` is:

```svelte
<!-- src/routes/(app)/feedback/+page.svelte -->
<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import { useBusy } from '@ampatspell/tiny/busy.svelte';
  import { createFields } from '@ampatspell/tiny/fields/index.svelte';
  import { notBlank } from '@ampatspell/tiny/fields/models/validator.svelte';
  import Actions from '@ampatspell/tiny/form/actions.svelte';
  import Content from '@ampatspell/tiny/form/content/content.svelte';
  import Fields from '@ampatspell/tiny/form/content/fields.svelte';
  import Rejection from '@ampatspell/tiny/form/content/rejection.svelte';
  import Form from '@ampatspell/tiny/form/form.svelte';
  import Page from '@ampatspell/tiny/page/page.svelte';
  import { sendFeedback } from './feedback.remote';

  const busy = useBusy();

  const fields = createFields({ data: { subject: '', body: '' } }, ({ string }) => ({
    subject: string('subject', { validator: notBlank }),
    body: string('body', { type: 'textarea', validator: notBlank }),
  }));

  const onSubmit = async () => {
    if (fields.touch()) {
      await busy.with(() => {
        return fields.attempt(async () => {
          await sendFeedback(fields.serialized.all);
          fields.rollback();
        });
      });
    }
  };
</script>

<Page label="Feedback">
  <Form {onSubmit}>
    <Rejection model={fields} />
    <Content>
      <Fields field={fields.record.subject} />
      <Fields field={fields.record.body} />
    </Content>
    <Actions>
      <Button type="submit" label="Send" />
    </Actions>
  </Form>
</Page>
```

- `touch()` shows the fields' errors, and returns whether they're all valid.
- `attempt()` runs what submits the form, and shows why it failed if it throws, in the `Rejection`. An error about one
  field is shown beside it with `withErrors()`, as in [an editor](fields.md#why-a-save-failed).
- `serialized` has the values: `all` of them, or the `dirty` ones.
- `rollback()` puts back the `data` the fields were given, here empty.

`data` can be a [`getter()`](models.md#a-model-with-options), from `@ampatspell/tiny/utils/options`, such as of
what a query has: a field that isn't edited follows it.

An input that isn't in a form, such as a search, can do without a field: `input.svelte`, `checkbox.svelte` and
`dropdown/basic/dropdown.svelte` take a value and say when it changes. A dropdown's `selected` is one of its `items`,
the same object: keep it in `$state.raw`, as `$state` makes another of it.

## Popups

`useConfirm()`, from `@ampatspell/tiny/confirm`, asks to confirm something, and `floating/tooltip.svelte` has a tooltip.
`dropdown/content/clickable.svelte` opens a popup beside what it renders. With `dropdown/basic/content.svelte` in it,
that's a menu:

```svelte
<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import Items from '@ampatspell/tiny/dropdown/basic/content.svelte';
  import Clickable from '@ampatspell/tiny/dropdown/content/clickable.svelte';

  const items = [
    { label: 'Duplicate', perform: () => duplicate() },
    { label: 'Delete', state: 'critical' as const, perform: () => remove() },
  ];
</script>

<Clickable>
  {#snippet content({ close })}
    <Items
      {items}
      selected={undefined}
      onSelect={(item) => {
        close();
        item?.perform();
      }}
    />
  {/snippet}
  {#snippet children({ isOpen, open })}
    <Button label="More" onClick={open} isExpanded={isOpen} />
  {/snippet}
</Clickable>
```

For any other, `useFloaters()`, from `@ampatspell/tiny/floating/floaters/model.svelte`, opens a snippet from code, and
its `response` resolves to what's picked in it, or to `close`, here `null`, if it's closed by Escape or a click outside
it. Without a `close`, those don't close it:

```svelte
<script lang="ts">
  import Button from '@ampatspell/tiny/button/button.svelte';
  import Card from '@ampatspell/tiny/card.svelte';
  import { useFloaters } from '@ampatspell/tiny/floating/floaters/model.svelte';
  import { center } from '@ampatspell/tiny/floating/position';

  const floaters = useFloaters();

  const onClick = async () => {
    const size = await floaters.open({
      snippet: sizes,
      request: ['Small', 'Large'],
      reference: document.body,
      position: center(),
      close: null,
    }).response;
    if (size) {
      pick(size);
    }
  };
</script>

{#snippet sizes({ request, resolve }: { request: string[]; resolve: (size: string | null) => void })}
  <Card width="fit">
    {#each request as size (size)}
      <Button variant="light" label={size} onClick={() => resolve(size)} />
    {/each}
  </Card>
{/snippet}

<Button label="Pick a size" {onClick} />
```
